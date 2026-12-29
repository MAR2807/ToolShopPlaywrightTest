const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { existsSync } = require('node:fs');
const { setTimeout: sleep } = require('node:timers/promises');

const cwd = path.resolve(__dirname, '../toolShopApp/practice-software-testing');

function checkDatabase() {
  const result = spawnSync('docker', ['compose', 'exec', '-T', 'laravel-api', 'php'], {
    cwd, encoding: 'utf8', timeout: 15000,
    input: String.raw`<?php
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
try {
    $db = $app['db']->connection();
    $tables = $db->select('SHOW TABLES');
    $missing = array_diff(['users', 'products', 'migrations', 'product_specs'],
        array_map(fn($row) => array_values((array)$row)[0], $tables));
    echo json_encode([
        'empty' => !$tables,
        'missing' => array_values($missing),
        'users' => $missing ? null : $db->table('users')->count(),
        'products' => $missing ? null : $db->table('products')->count(),
    ]);
} catch (Throwable $e) {
    echo json_encode(['error' => 'Laravel database query failed (code '.$e->getCode().'). Check MariaDB and Laravel logs.']);
}`,
  });
  if (result.error) throw result.error;
  const line = result.stdout.trim().split(/\r?\n/).pop();
  if (result.status !== 0 || !line.startsWith('{')) {
    throw new Error('Laravel could not start the database check. Check laravel-api and composer logs.');
  }
  const { error, empty, missing, users, products } = JSON.parse(line);
  if (error) throw new Error(error);
  if (empty) throw new Error('Database is empty. To initialize default data from the app directory, run docker compose exec laravel-api php artisan migrate --seed');
  if (missing.length) throw new Error('Missing tables: ' + missing.join(', ') + '. Check Laravel migrations.');
  if (!users || !products) throw new Error('Missing test data. Check user and product seeders.');
  return users + ' users, ' + products + ' products';
}
async function checkUrl(url, api = false) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  if (api) {
    const body = await response.json();
    if (!Array.isArray(body.data) || !body.data.length) throw new Error('No products returned');
  } else if (!(await response.text()).includes('<app-root')) {
    throw new Error('ToolShop app root missing');
  }
  return 'HTTP ' + response.status;
}

async function waitFor(label, check, seconds) {
  const deadline = Date.now() + seconds * 1000;
  let previous;
  while (true) {
    try {
      console.log('[OK] ' + label + ' - ' + await check());
      return;
    } catch (error) {
      const reason = error.cause?.message || error.message;
      if (Date.now() >= deadline) throw new Error(label + ' - ' + reason);
      if (reason !== previous) console.log('Waiting for ' + label + ' - ' + reason);
      previous = reason;
      await sleep(2000);
    }
  }
}

function engineReady() {
  const result = spawnSync('docker', ['info'], { stdio: 'ignore', timeout: 5000 });
  if (result.error?.code === 'ENOENT') {
    throw new Error('Docker CLI not found. Install Docker Desktop and reopen your terminal or orchestrator.');
  }
  return result.status === 0;
}

async function ensureDocker() {
  if (engineReady()) return;

  console.log('Docker engine unavailable. Starting Docker Desktop...');
  const start = spawnSync('docker', ['desktop', 'start', '--detach'], {
    stdio: 'inherit', timeout: 30000,
  });
  if (start.status !== 0 && !engineReady()) {
    throw new Error('Could not start Docker Desktop automatically. Start Docker manually or update Docker Desktop and retry.');
  }
  await waitFor('Docker engine', () => {
    if (!engineReady()) throw new Error('Check Docker Desktop and your Docker connection.');
    return 'ready';
  }, 120);
}

function startServices(services) {
  const up = spawnSync('docker', ['compose', 'up', '-d', ...services], { cwd, stdio: 'inherit' });
  if (up.error) throw up.error;
  if (up.status !== 0) throw new Error('Docker Compose startup failed. Check Docker Desktop and the output above.');
}

async function main() {
  if (!process.argv.includes('--check-only')) {
    await ensureDocker();
    const config = spawnSync('docker', ['compose', 'config', '--services'], { cwd, encoding: 'utf8' });
    if (config.error) throw config.error;
    if (config.status !== 0) throw new Error('Could not read Compose services: ' + config.stderr.trim());
    // The development Nginx config resolves phpMyAdmin at startup, but Compose
    // only declares Laravel as a dependency of web. Start the upstream first.
    if (config.stdout.split(/\s+/).includes('phpmyadmin')) {
      startServices(['phpmyadmin']);
    }
    // Re-running the one-shot installer can change ownership of active Laravel logs.
    const services = existsSync(path.join(cwd, 'sprint5/API/vendor/autoload.php'))
      ? ['mariadb', 'laravel-api', 'web', 'angular-ui']
      : [];
    startServices(services);
  }
  await waitFor('MariaDB', checkDatabase, 30);
  await waitFor('Laravel API (localhost:8091/products)', () => checkUrl('http://localhost:8091/products', true), 60);
  await waitFor('Website (localhost:4200)', () => checkUrl('http://localhost:4200'), 300);
  console.log('ToolShop is ready at http://localhost:4200');
}

main().catch(error => {
  console.error('[FAILED] ' + error.message);
  console.error('ToolShop app directory: ' + cwd);
  process.exitCode = 1;
});
