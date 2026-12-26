import { test, expect } from './checkoutFixtures';

test.describe('Guest billing address', { tag: '@guest' }, () => {
  test('Postcode lookup fills the street, city and state returned by ToolShop', async ({ guestBilling: billing, page }) => {
    const lookup = page.waitForResponse('**/postcode-lookup?*');
    await billing.fillBillingInfo();
    const response = await lookup;
    expect(response.ok()).toBeTruthy();
    const address = await response.json();
    for (const [field, value] of [
      [billing.streetField, address.street],
      [billing.cityField, address.city],
      [billing.stateField, address.state],
    ] as const) {
      expect(value).toMatch(/\S/);
      await expect(field).toHaveValue(value);
    }
    await expect(billing.proceedButton).toBeEnabled();
  });

  test('Missing house number blocks checkout until supplied', async ({ guestBilling: billing }) => {
    await billing.countryField.selectOption('US');
    await billing.postalCodeField.fill('95014');
    await expect(billing.proceedButton).toBeDisabled();
    await billing.houseNumberField.fill('1');
    await expect(billing.proceedButton).toBeEnabled();
    await billing.houseNumberField.clear();
    await expect(billing.proceedButton).toBeDisabled();
  });

  test('Invalid US postal code can be corrected', async ({ guestBilling: billing, page }) => {
    await billing.countryField.selectOption('US');
    await billing.postalCodeField.fill('ABCDE');
    await billing.houseNumberField.fill('1');
    const error = page.getByTestId('postcode-lookup-error');
    await expect(error).toContainText('postal code format is not valid');
    await expect(billing.proceedButton).toBeDisabled();
    await billing.postalCodeField.fill('95014');
    await expect(billing.proceedButton).toBeEnabled();
    await expect(error).toBeHidden();
  });

  test('Changing country rechecks the postal code against the new format', async ({ guestBilling: billing, page }) => {
    await billing.fillBillingInfo();
    await expect(billing.proceedButton).toBeEnabled();
    await billing.countryField.selectOption('NL');
    const error = page.getByTestId('postcode-lookup-error');
    await expect(error).toContainText('postal code format is not valid');
    const lookup = page.waitForResponse('**/postcode-lookup?*');
    await billing.postalCodeField.fill('1011AB');
    const response = await lookup;
    expect(response.ok()).toBeTruthy();
    await expect(billing.cityField).toHaveValue((await response.json()).city);
    await expect(error).toBeHidden();
    await expect(billing.proceedButton).toBeEnabled();
  });
});
