import { test, expect } from './checkoutFixtures';

test.describe('Guest order confirmation', { tag: '@guest' }, () => {
  test('Confirmation shows the invoice issued for this purchase', async ({ guestPayment, page }) => {
    await guestPayment.payWithCashOnDelivery();
    await expect(guestPayment.confirmButton).toBeEnabled();
    await expect(guestPayment.orderConfirmation).toBeHidden();

    const invoice = page.waitForResponse(response =>
      response.url().endsWith('/invoices/guest') && response.request().method() === 'POST');
    await guestPayment.confirmOrder();
    const response = await invoice;
    expect(response.ok()).toBeTruthy();
    const { invoice_number } = await response.json();
    expect(invoice_number).toMatch(/^INV-\d+$/);
    await expect(guestPayment.orderConfirmation).toContainText(invoice_number);
    await expect(guestPayment.confirmButton).toBeHidden();
  });

  test('Placing an order clears the cart and keeps it empty after reload', async ({ guestPayment, navbar, page }) => {
    await expect(navbar.navCart).toBeVisible();
    await guestPayment.payWithCashOnDelivery();
    await guestPayment.confirmOrder();
    await expect(guestPayment.orderConfirmation).toBeVisible();
    await expect(navbar.navCart).toBeHidden();
    await navbar.navHome.click();
    await expect(page).toHaveURL('/');
    await page.reload();
    await expect(page.getByTestId('product-name').first()).toBeVisible();
    await expect(navbar.navCart).toBeHidden();
  });
});
