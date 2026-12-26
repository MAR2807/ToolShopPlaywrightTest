import { test, expect } from '@playwright/test';

test('admin session is reused without logging in again', async ({ page }) => {
  await page.goto('/admin/dashboard');
  await expect(page.getByTestId('page-title')).toHaveText('Sales over the years');
});
