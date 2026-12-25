import { test, expect } from '../../fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Sorting by price low to high orders products by price', async ({ catalogPage }) => {
  // Arrange
  await expect(catalogPage.productPrices.first()).toBeVisible();
  const initialPrices = await catalogPage.productPrices.allTextContents();

  // Act
  await catalogPage.sortSelect.selectOption({ label: 'Price (Low - High)' });

  // Assert
  await expect.poll(() => catalogPage.productPrices.allTextContents()).not.toEqual(initialPrices);
  const prices = (await catalogPage.productPrices.allTextContents())
    .map((price) => Number(price.replace('$', '')));
  expect(prices.length).toBeGreaterThan(1);
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
});

// test('Sorting by price high to low orders products by descending price')
// test('Sorting by name A to Z orders products alphabetically')
// test('Sorting by name Z to A reverses alphabetical order')
// test('Resetting sorting restores the default order')
// test('Sort order continues across page boundaries')
