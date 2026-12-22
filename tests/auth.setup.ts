import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../pages/loginPage';
import { requireEnv } from './support/env';

const users = [
  { role: 'admin', emailVar: 'ADMIN_EMAIL', passwordVar: 'ADMIN_PASSWORD' },
  { role: 'customer', emailVar: 'CUSTOMER_EMAIL', passwordVar: 'CUSTOMER_PASSWORD' },
] as const;

for (const user of users) {
  setup(`authenticate as ${user.role}`, async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('nav-sign-in').click();
    const loginPage = new LoginPage(page);
    await loginPage.login({
      email: requireEnv(user.emailVar),
      password: requireEnv(user.passwordVar),
    });

    // Logged in once the sign-in link is gone from the nav.
    await expect(page.getByTestId('nav-sign-in')).toBeHidden();

    // await page.context().storageState({ path: `playwright/.auth/${user.role}.json` });
  });
}
