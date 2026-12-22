import { test, expect } from '../../fixtures';
import { users } from '../../test-data/users';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test.describe('Login', () => {
  test('customer can sign in', async ({ loginPage, page, accountPage, navbar }) => {
    await page.getByTestId('nav-sign-in').click();
    await loginPage.login(users.customer1());

    await expect(page).toHaveURL(/\/account/);
    await expect(accountPage.pageTitle).toHaveText('My account');
    await expect(navbar.navMenu).toHaveText('Jane Doe');
  });

  test('wrong password shows an error', async ({ loginPage, page }) => {
    await page.getByTestId('nav-sign-in').click();
    await loginPage.login(users.invalidCustomer1());

    await expect(page.getByText('Invalid email or password')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
  });

  test('unknown email shows an error', async ({ loginPage, page }) => {
    await page.getByTestId('nav-sign-in').click();
    await loginPage.login(users.invalidCustomer2());

    await expect(page.getByText('Invalid email or password')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
  });

  test('empty fields show required messages', async ({ loginPage, page }) => {
    await page.getByTestId('nav-sign-in').click();
    await loginPage.login(users.invalidCustomer3());

    await expect(page.getByText('Email is required')).toBeVisible();
    await expect(page.getByText('Password is required')).toBeVisible();
    await expect(page.getByTestId('login-submit')).toBeVisible();
  });

  test('malformed email is rejected', async ({ loginPage, page }) => {
    await page.getByTestId('nav-sign-in').click();
    await loginPage.login(users.malformedEmailUser());

    await expect(page.getByTestId('email-error')).toBeVisible()
    await expect(page.getByTestId('email-error')).toHaveText('Email format is invalid');
  });

  test('admin can sign in and reaches the admin area', async ({ loginPage, page }) => {
    await page.getByTestId('nav-sign-in').click();
    await loginPage.login(users.admin());

    await expect(page.getByTestId('page-title')).toHaveText('Sales over the years');
  });
});