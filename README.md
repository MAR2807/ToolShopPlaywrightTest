# ToolShop Playwright test suite

Run the commands below from the test suite root. To start ToolShop and run tests in one step, open the GUI with `npm run orchestrator`, leave **Start Docker before tests** checked, and click **Run tests**.

## GitHub Actions

The [Playwright Tests workflow](.github/workflows/playwright.yml) runs on pushes and pull requests targeting `main` or `master`. To start it manually, open **Actions → Playwright Tests → Run workflow**.

Each run checks out a pinned ToolShop revision, starts the Sprint 5 services on Ubuntu, and seeds a fresh MariaDB database. It uses public demo accounts from that database. No repository secrets or local `.env` file are needed. The workflow type-checks the suite and runs all Playwright projects in Chromium with two workers.

Open a run and download **playwright-report** under **Artifacts**. Extract it and open `index.html`. Reports are retained for 14 days. If startup fails before Playwright generates a report, check the failed step and container logs instead.

## First-time setup

Install Node.js with npm, Docker with Compose, and Python 3 with Tkinter for the GUI. Complete Docker Desktop's first-time setup. The startup script expects the ToolShop app at `../toolShopApp/practice-software-testing` relative to this repository.

```sh
npm ci
npx playwright install chromium
```

If you don't have a `.env` file, copy `.env.example` to `.env`. Set `BASE_URL=http://localhost:4200` and fill in the test account credentials. The startup checks always target the local ToolShop services, even if you change Playwright's `BASE_URL`.

## Start and check ToolShop

```sh
npm run docker:up
```

The script checks `docker info` first. If the engine is unavailable, it runs `docker desktop start --detach` and waits up to two minutes for the engine. If your installation lacks this command, start Docker manually before running the script.

Once Docker is ready, the script runs `docker compose up -d` in the app directory, then checks the following services in order. It retries while services start.

| Service | What must be ready | Retry window |
| --- | --- | --- |
| MariaDB | Laravel can access the `users`, `products`, `migrations`, and `product_specs` tables. Users and products each have at least one row. | 30 seconds |
| Laravel API | [Products endpoint](http://localhost:8091/products) returns a nonempty product list. | 1 minute |
| Website | [ToolShop](http://localhost:4200) serves the Angular app root. | 5 minutes |

**If containers are already running**, use `node docker-up.js --check-only` to run just the readiness checks. This skips Docker startup and Compose changes. The checks don't reset or seed the database, and they don't attempt a login.

Look for `ToolShop is ready` on success. A failed check prints `[FAILED]`, identifies the problem, and exits with a nonzero status. This command leaves the containers running and doesn't launch tests.

## Run tests in the GUI

```sh
npm run orchestrator
```

Opening the GUI alone doesn't start Docker. Choose **All suites** for the full run or select a **Suite** to enable the **Spec** dropdown. For example, choose **checkout** and **endToEnd.spec.ts**. Check **Show browser** to watch Chromium during the run.

The GUI discovers tests when it opens. After saving changes, click **Refresh tests** to find new tests and remove deleted ones without restarting the GUI or starting Docker. Matching selections are kept.

Click a test to select it. Click more rows to add tests, or click a selected row again to deselect it. Use **All suites** to select across suites. Changing the suite or spec clears the selection.

**If no rows are selected, all tests in the current scope will run.** Use **Clear selection** to return to that behavior. Check the count and click **Preview tests** before running. Playwright may also run required authentication setup for admin and customer tests.

| Action | What happens |
| --- | --- |
| **Start Docker** | Runs `npm run docker:up` with all checks, without launching tests. |
| **Open Codegen** | Opens Playwright’s recorder at `BASE_URL` (default `http://localhost:4200`). It respects **Start Docker before tests** and ignores test selections. Copy the generated code before closing the recorder. |
| **Restart GUI** | Reopens the launcher with default settings and refreshes the test list. Available when idle. Docker containers keep running. |
| **Stop Docker** | Runs `npm run docker:stop` to stop only the ToolShop Compose services. Containers and volumes are kept. Docker Desktop stays running. |
| **Preview tests** | Lists matching tests without starting Docker or executing tests. |
| **Debug test** | Select exactly one test to enable this button. It runs Playwright with `--debug=inspector` and respects **Start Docker before tests**. The browser opens even when **Show browser** is unchecked. Use **Step over** or **Resume** in Playwright Inspector to advance. |
| **Run tests** with **Start Docker before tests** checked (default) | Runs `npm run docker:up` and starts Playwright only if every check passes. Leave this checked to verify an already running stack. |
| **Run tests** with the checkbox cleared | Skips both Compose and the checks. Playwright runs immediately against the configured site. |
| **Cancel task** | Cancels the active command. To stop ToolShop during a test run, cancel the run first, then click **Stop Docker**. |

The GUI log shows command output and errors. After a test run, use `npx playwright show-report` to open the HTML report.

## Troubleshoot an empty database

If login returns HTTP 500, run `npm run docker:up` and read the first failed check. A missing `users` table can cause this error.

**Only if the check reports an empty database** and you want the default test data, run this command from the test suite root.

```sh
docker compose --project-directory ../toolShopApp/practice-software-testing exec laravel-api php artisan migrate --seed
```

Run `npm run docker:up` again to verify the result. Seeding creates default records. It cannot recover custom records from a previous Docker volume.

If you expected existing data, check which MariaDB volume is attached before initializing anything. If only some tables are missing, inspect migration status from the test suite root.

```sh
docker compose --project-directory ../toolShopApp/practice-software-testing exec laravel-api php artisan migrate:status
```

Avoid `migrate:fresh` on a database you want to keep. It drops existing tables.
