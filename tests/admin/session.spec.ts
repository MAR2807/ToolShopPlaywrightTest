import { test, expect } from '@playwright/test';

test('admin session is reused without logging in again', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('nav-sign-in')).toBeHidden();
});
