# ToolShop Playwright test suite

[![Playwright Tests](https://github.com/MAR2807/ToolShopPlaywrightTest/actions/workflows/playwright.yml/badge.svg?branch=master)](https://github.com/MAR2807/ToolShopPlaywrightTest/actions/workflows/playwright.yml)

This TypeScript suite tests [Practice Software Testing's ToolShop](https://github.com/testsmith-io/practice-software-testing) through Chromium and direct HTTP requests. It follows shoppers from product search through checkout and verifies that completed orders appear in invoice history.

[View all 63 passing checks](https://github.com/MAR2807/ToolShopPlaywrightTest/actions/runs/51887038767) · [First-time setup](#run-locally) · [Explore the tests](tests/) · [Orchestrator controls](#orchestrator-controls)

## Run a test with the desktop orchestrator

Use the [orchestrator](orchestrator.py) to select tests, start ToolShop, and follow the results in a live log. You can also watch Chromium run the test.

**First visit?** Complete the [one-time setup](#run-locally), including database seeding. The GUI requires Python 3 with Tkinter and the `python` command on your PATH.

**Already set up, even after a reboot?** From the test suite folder, run just this command.

```sh
npm run orchestrator
```

1. Leave **Start Docker before tests** checked. Select **catalog** under **Suite** and **search.spec.ts** under **Spec**.
2. Select **Searching filters the catalog results** and check **Show browser** to watch Chromium.
3. Click **Run tests**. Watch the log for the database, Laravel API, and website checks, followed by the Playwright results.

Opening the GUI discovers tests. Clicking **Run tests** starts Docker Desktop if needed, brings up ToolShop, and waits for the services to respond. You do not need to start Laravel separately. A normal reboot keeps the existing database. If the database is empty, the launcher stops and [reports the setup issue](#troubleshoot-an-empty-database) without reseeding it.

For the full suite, choose **All suites**, click **Clear selection**, then **Run tests**. Use **Preview tests** to check the selection without starting Docker.

## What the suite checks

| Area | Checks | Examples |
| --- | ---: | --- |
| [API](tests/api/) | 8 | Product search and details, combined filters, cart persistence and quantity limits, gift card validation |
| [Catalog](tests/catalog/) | 13 | Search, combined category and price filters, sorting, pagination, product details, failed requests and recovery |
| [Login](tests/auth/login.spec.ts) | 6 | Customer and admin login, incorrect credentials, required fields, email format |
| [Checkout](tests/checkout/) | 30 | Guest and signed-in purchases, cart changes, five payment methods, billing validation, recovery after failures |
| [Customer](tests/customer/) and [admin](tests/admin/) | 3 | Role-specific access with saved sessions and a fresh customer login |
| [Authentication setup](tests/auth.setup.ts) | 2 | Sign in and save separate browser states for the two roles |
| [API preflight](tests/preflight/products.spec.ts) | 1 | Confirm that Laravel can read a known seeded product and its category |

Playwright reports **60 tests and 3 setup checks**. The suite runs against a local Sprint 5 instance. Successful purchases create orders in that instance.

Before browser tests, Playwright runs one read-only API preflight per invocation. It searches for Combination Pliers in the Pliers category. An unreachable API or missing seed record stops dependent browser projects. This spot check does not verify every table or seed the database. The Docker checks below also verify required tables and user and product counts.

The [API project](tests/api/) uses Playwright's request fixture without launching a browser. It targets `API_BASE_URL` (default `http://localhost:8091`) independently of the website's `BASE_URL`. Each cart test creates and deletes its own cart. Payment checks validate input without creating orders.

## Three tests worth reviewing

- [Repeat purchase](tests/checkout/endToEnd.spec.ts) waits for the first cart to clear, buys a different product in the same session, and compares the two invoice numbers. This catches stale cart contents that a single purchase would miss.
- [Payment validation](tests/checkout/payment.spec.ts) keeps the guest checkout journey constant and varies the payment method. Each valid case checks payment acceptance and invoice creation. Invalid cases check the field error and disabled payment button.
- [Invoice recovery](tests/checkout/errorHandling.spec.ts) intercepts the invoice request to return an HTTP 500, verifies that the cart survives, then removes the interception and retries against the real API. The demo app shows no visible error for this failure. The test covers recovery, leaving that feedback gap documented as an observation.

## How the suite is organized

[Page objects](pages/) hold locators and reusable actions. [Playwright fixtures](fixtures/index.ts) create them per test. [Checkout fixtures](tests/checkout/checkoutFixtures.ts) let each scenario start at sign-in, billing, or payment through the UI. The specs keep the expected outcomes visible in the test code.

The [Playwright configuration](playwright.config.ts) separates projects by feature and role. Admin and customer tests depend on authentication setup. Saved sessions stay in the Git-ignored directory `playwright/.auth/`. Login and checkout tests start with clean browser storage so they can exercise sign-in themselves.

## Run locally

Install Git, Node.js 24 with npm, and Docker with Compose. Start Docker Desktop or your Docker engine. Python 3 with Tkinter is optional for the desktop launcher.

### 1. Get the suite and the demo app

From a new parent directory, run the following commands. The two repositories are siblings because the Docker launcher looks for the app at `../toolShopApp/practice-software-testing`.

```sh
git clone --branch master https://github.com/MAR2807/ToolShopPlaywrightTest.git
git clone https://github.com/testsmith-io/practice-software-testing.git toolShopApp/practice-software-testing
git -C toolShopApp/practice-software-testing checkout ae7caecb811dd8952c09d997e69be7cb946ecd44
cd ToolShopPlaywrightTest
npm ci
npx playwright install chromium
```

Copy [`.env.example`](.env.example) to `.env` if you do not already have one. The template uses the public demo accounts created by the Sprint 5 seeders and deliberately invalid inputs for negative tests. Keep personal credentials out of this file.

```sh
node -e "const fs = require('node:fs'); fs.copyFileSync('.env.example', '.env', fs.constants.COPYFILE_EXCL)"
```

### 2. Initialize a new demo database

Run these commands from the suite root for a **new, empty** ToolShop installation. For an existing seeded installation, skip to step 3.

```sh
docker compose --project-directory ../toolShopApp/practice-software-testing up -d phpmyadmin
docker compose --project-directory ../toolShopApp/practice-software-testing up -d
docker compose --project-directory ../toolShopApp/practice-software-testing wait composer
docker compose --project-directory ../toolShopApp/practice-software-testing exec -T -u root laravel-api chown -R www-data:www-data storage bootstrap/cache
docker compose --project-directory ../toolShopApp/practice-software-testing exec laravel-api php artisan migrate --seed
```

The first startup builds containers and installs PHP and Angular dependencies. Wait for Composer to exit successfully before continuing. The ownership command lets Laravel write its logs and cache even when the Composer and API containers use different user IDs. Seeding creates demo records. It cannot restore data from an old volume.

### 3. Launch the orchestrator or run from the terminal

For the [guided GUI walkthrough](#run-a-test-with-the-desktop-orchestrator), run `npm run orchestrator` from the suite root. To run the full suite directly from the terminal, use these commands.

```sh
npm run docker:up
npx playwright test --workers=2
npx playwright show-report
```

| Task | Command |
| --- | --- |
| List discovered tests | `npx playwright test --list` |
| Check API connectivity and seed data only | `npx playwright test --project=preflight` |
| Run direct API checks only | `npx playwright test --project=api` |
| Run checkout only | `npx playwright test --project=checkout` |
| Watch the payment tests | `npx playwright test tests/checkout/payment.spec.ts --headed` |
| Type-check the suite | `npx tsc --noEmit` |
| Stop services and keep data | `npm run docker:stop` |

## GitHub Actions

The [workflow](.github/workflows/playwright.yml) runs on pushes and pull requests targeting `main` or `master`. Each Ubuntu runner checks out the pinned app revision, installs dependencies, checks MariaDB through Laravel, and seeds a fresh database. The suite runs with two workers after the API and website pass readiness checks. CI uses the public demo accounts and needs no repository secrets.

Open [Playwright Tests](https://github.com/MAR2807/ToolShopPlaywrightTest/actions/workflows/playwright.yml), select a run, and download **playwright-report** under **Artifacts**. Extract it and open `index.html`. GitHub keeps reports for 14 days. Playwright records a trace on the first retry. If startup fails before tests begin, inspect the failed step and container diagnostics.

## Docker readiness checks

```sh
npm run docker:up
```

The script checks `docker info` first. If the engine is unavailable, it runs `docker desktop start --detach` and waits up to two minutes for the engine. If your installation lacks this command, start Docker manually before running the script.

The local Nginx configuration needs phpMyAdmin to be running when the web server starts. The launcher starts phpMyAdmin first when the Compose configuration includes it. It then brings up MariaDB, Laravel, the web server and Angular without rerunning Composer if PHP dependencies are already installed. It retries the following checks while services start.

| Service | What must be ready | Retry window |
| --- | --- | --- |
| MariaDB | Laravel can access the `users`, `products`, `migrations`, and `product_specs` tables. Users and products each have at least one row. | 30 seconds |
| Laravel API | [Products endpoint](http://localhost:8091/products) returns a nonempty product list. | 1 minute |
| Website | [ToolShop](http://localhost:4200) serves the Angular app root. | 5 minutes |

**If containers are already running**, use `node docker-up.js --check-only` to run just the readiness checks. This skips Docker startup and Compose changes. The checks don't reset or seed the database, and they don't attempt a login.

Look for `ToolShop is ready` on success. A failed check prints `[FAILED]`, identifies the problem, and exits with a nonzero status. This command leaves the containers running and doesn't launch tests.

## Orchestrator controls

Choose a **Suite** to enable the **Spec** dropdown. For example, choose **checkout** and **endToEnd.spec.ts**. Check **Show browser** to watch Chromium during the run.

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
| **Run tests** with the checkbox cleared | Skips Docker startup and Docker checks. Browser projects still run the API preflight. Set both `BASE_URL` and `API_BASE_URL` for the same environment. |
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
