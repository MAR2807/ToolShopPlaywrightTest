import { test, expect } from '../../fixtures';
import { requireEnv } from '../support/env';

test('customer session is reused without logging in again', async ({ page }) => {
  await page.goto('/account');
  await expect(page.getByTestId('page-title')).toHaveText('My account');
});

test.describe('customer login', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('customer is able to sign in', async ({ page, loginPage }) => {
    await page.goto('/');
    await page.getByTestId('nav-sign-in').click();

    await loginPage.login({
      email: requireEnv('CUSTOMER_EMAIL'),
      password: requireEnv('CUSTOMER_PASSWORD'),
    });

    await expect(page.getByTestId('page-title')).toHaveText('My account');
    await expect(page.getByTestId('nav-sign-in')).toBeHidden();
  });
});
