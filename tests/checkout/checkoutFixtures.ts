import { test as base, expect } from '../../fixtures';
import type { BillingAddressPage } from '../../pages/checkout/billingAddressPage';
import type { PaymentPage } from '../../pages/checkout/paymentPage';

export { expect };

export const test = base.extend<{
  atSignIn: void;
  guestBilling: BillingAddressPage;
  guestPayment: PaymentPage;
}>({
  atSignIn: async ({ page, catalogPage, productDetailPage, navbar, cartPage }, use) => {
    await page.goto('/');
    await catalogPage.clickItemByName('Combination Pliers');
    await productDetailPage.addToCart.click();
    await navbar.navCart.click();
    await cartPage.proceedButton.click();
    await expect(page.getByTestId('login-submit')).toBeVisible();
    await use();
  },

  guestBilling: async ({ atSignIn, checkoutPage, billingAddressPage }, use) => {
    await checkoutPage.continueAsGuest('guest@example.com', 'Alex', 'Smith');
    await expect(billingAddressPage.pageTitle).toBeVisible();
    await use(billingAddressPage);
  },

  guestPayment: async ({ guestBilling, paymentPage }, use) => {
    await guestBilling.fillBillingInfo();
    await guestBilling.proceedButton.click();
    await expect(paymentPage.paymentMethod).toBeVisible();
    await use(paymentPage);
  },
});
