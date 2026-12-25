/**
 * Custom fixtures: the single place specs get their page objects from.
 *
 * HOW IT WORKS
 * - `base` is Playwright's built-in `test` (already has page, context, request).
 * - `base.extend({...})` returns a NEW `test` = built-ins + the fixtures below.
 * - Each entry maps a fixture name to a function that builds it.
 * - A fixture is only built for tests that name it in their argument:
 *     test('x', async ({ loginPage }) => {})   // builds LoginPage
 *     test('y', async ({ page }) => {})        // does NOT build LoginPage
 * - Fresh instance per test (default scope), so no state leaks between tests.
 *
 * ADDING A NEW PAGE OBJECT (both steps required)
 * 1. Add it to the `Pages` type   -> gives type checking / autocomplete
 * 2. Add it to `extend({...})`    -> actually creates it at runtime
 *    Missing step 2 compiles fine but fails at runtime (unknown fixture).
 *
 * IN SPECS
 * - Import { test, expect } from this file, NOT from '@playwright/test'.
 */
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/loginPage';
import { AccountPage } from '../pages/accountPage';
import { Navbar } from '../pages/navbar';
import { CatalogPage } from '../pages/catalogPage'
import { ProductDetailPage } from '../pages/productDetailPage'
import { BillingAddressPage } from '../pages/checkout/billingAddressPage';
import { CartPage } from '../pages/cartPage';
import { CheckoutPage } from '../pages/checkout/checkoutPage';
import { PaymentPage } from '../pages/checkout/paymentPage';
import { OrderConfirmationPage } from '../pages/checkout/orderConfirmationPage';


// Type only: tells TypeScript which fixture names exist. No runtime effect.
type Pages = {
  loginPage: LoginPage;
  accountPage: AccountPage;
  navbar: Navbar;
  catalogPage: CatalogPage
  productDetailPage: ProductDetailPage;
  billingAddressPage: BillingAddressPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  paymentPage: PaymentPage;
  orderConfirmationPage: OrderConfirmationPage;
};

export const test = base.extend<Pages>({
  // `{ page }` is a dependency: Playwright builds `page` first and passes it in.
  // Fixtures can depend on other fixtures this way, e.g. `{ loginPage }`.
  loginPage: async ({ page }, use) => {
    // Code before use() = setup. Code after use() = teardown (runs when the test ends).
    await use(new LoginPage(page));
  },
  accountPage: async ({ page }, use) => {
    await use(new AccountPage(page));
  },

  navbar: async ({ page }, use) => {
    await use(new Navbar(page));
  },

  catalogPage: async ({ page }, use) => {
    await use(new CatalogPage(page));
  },
  productDetailPage: async ({ page }, use) => {
    await use(new ProductDetailPage(page));
  },
  billingAddressPage: async ({ page }, use) => {
    await use(new BillingAddressPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  paymentPage: async ({ page }, use) => {
    await use(new PaymentPage(page));
  },
  orderConfirmationPage: async ({ page }, use) => {
    await use(new OrderConfirmationPage(page));
  },
});

// Re-exported so specs need only one import line.
export { expect } from '@playwright/test';
