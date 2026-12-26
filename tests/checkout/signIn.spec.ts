import { test, expect } from './checkoutFixtures';
import { users } from '../../test-data/users';

test.describe('Checkout sign-in', () => {
  test.beforeEach(async ({ atSignIn }) => {});

  test('Invalid credentials keep the customer on the sign-in step', async ({ loginPage, page }) => {
    await loginPage.login(users.invalidCustomer1());
    await expect(page.getByTestId('login-error')).toContainText('Invalid email or password');
    await expect(loginPage.submitButton).toBeVisible();
    await expect(page.getByTestId('proceed-2')).toBeHidden();
  });

  test('Guest must provide an email and both names', async ({ page }) => {
    await page.getByRole('tab', { name: /guest/i }).click();
    await page.getByTestId('guest-submit').click();
    for (const field of ['email', 'first-name', 'last-name']) {
      await expect(page.getByTestId(`guest-${field}-error`)).toContainText(/required/i);
    }
    await expect(page.getByTestId('proceed-2-guest')).toBeHidden();
  });

  test('Guest can correct a malformed email and continue to billing', async ({ page, billingAddressPage }) => {
    await page.getByRole('tab', { name: /guest/i }).click();
    await page.getByTestId('guest-email').fill('invalid');
    await page.getByTestId('guest-first-name').fill('Alex');
    await page.getByTestId('guest-last-name').fill('Smith');
    await page.getByTestId('guest-submit').click();
    await expect(page.getByTestId('guest-email-error')).toContainText(/format|valid/i);
    await page.getByTestId('guest-email').fill('guest@example.com');
    await page.getByTestId('guest-submit').click();
    await page.getByTestId('proceed-2-guest').click();
    await expect(billingAddressPage.pageTitle).toBeVisible();
  });

  test('Customer can switch from the guest form to sign-in', async ({ page, loginPage, navbar }) => {
    await page.getByRole('tab', { name: /guest/i }).click();
    await page.getByTestId('guest-email').fill('guest@example.com');
    await page.getByRole('tab', { name: /sign in/i }).click();
    await loginPage.login(users.customer1());
    await expect(navbar.navMenu).toBeVisible();
    await expect(page.getByTestId('proceed-2')).toBeEnabled();
    await expect(page.getByTestId('proceed-2-guest')).toBeHidden();
  });
});
