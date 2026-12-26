import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../pages/loginPage';
import { requireEnv } from './support/env';

const users = [
  { role: 'admin', emailVar: 'ADMIN_EMAIL', passwordVar: 'ADMIN_PASSWORD', title: 'Sales over the years' },
  { role: 'customer', emailVar: 'CUSTOMER_EMAIL', passwordVar: 'CUSTOMER_PASSWORD', title: 'My account' },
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

    await expect(page.getByTestId('page-title')).toHaveText(user.title);
    await page.context().storageState({ path: `playwright/.auth/${user.role}.json` });
  });
}
