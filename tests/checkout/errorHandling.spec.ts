import { test, expect } from './checkoutFixtures';

test.describe('Guest checkout failures', { tag: '@guest' }, () => {
  test('Postcode service failure blocks incomplete billing and allows recovery', async ({ guestBilling, page }) => {
    const endpoint = '**/postcode-lookup?*';
    await page.route(endpoint, route => route.fulfill({
      status: 502, json: { message: 'Postcode service unavailable' },
    }));
    await guestBilling.fillBillingInfo();
    const error = page.getByTestId('postcode-lookup-error');
    await expect(error).toHaveText('Postcode service unavailable');
    await expect(guestBilling.proceedButton).toBeDisabled();

    await page.unroute(endpoint);
    await guestBilling.houseNumberField.fill('2');
    await expect(guestBilling.proceedButton).toBeEnabled();
    await expect(error).toBeHidden();
  });

  test('Declined payment displays an error and can be retried', async ({ guestPayment, page }) => {
    const endpoint = '**/payment/check';
    await page.route(endpoint, route => route.fulfill({
      status: 422, json: { error: 'Payment declined' },
    }));
    await guestPayment.payWithCashOnDelivery();
    const error = page.getByTestId('payment-error-message');
    await expect(error).toHaveText('Payment declined');
    await expect(guestPayment.confirmButton).toBeHidden();
    await expect(guestPayment.successMessage).toBeHidden();

    await page.unroute(endpoint);
    await guestPayment.finishButton.click();
    await expect(guestPayment.confirmButton).toBeEnabled();
    await expect(error).toBeHidden();
  });

  test('Invoice failure preserves the cart and allows a successful retry', async ({ guestPayment, navbar, page }) => {
    const endpoint = '**/invoices/guest';
    await guestPayment.payWithCashOnDelivery();
    await page.route(endpoint, route => route.fulfill({
      status: 500, json: { message: 'Invoice creation failed' },
    }));
    const failure = page.waitForResponse(endpoint);
    await guestPayment.confirmOrder();
    expect((await failure).status()).toBe(500);
    await expect(guestPayment.orderConfirmation).toBeHidden();
    await expect(navbar.navCart).toBeVisible();
    await expect(guestPayment.confirmButton).toBeEnabled();

    await page.unroute(endpoint);
    await guestPayment.confirmOrder();
    await expect(guestPayment.orderConfirmation).toContainText(/INV-\d+/);
    await expect(navbar.navCart).toBeHidden();
  });
});
