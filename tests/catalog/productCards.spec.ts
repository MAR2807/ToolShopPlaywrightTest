import { test, expect } from '../../fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Item click navigates to product detail page', async ({ page, catalogPage, productDetailPage }) => {
  // Arrange
  const productName = 'Combination Pliers';

  // Act
  await catalogPage.clickItemByName(productName);

  // Assert
  await expect(page).toHaveURL(/product/);
  await expect(productDetailPage.pageTitle).toHaveText(productName);
});

test('Each item has a populated price', async ({ catalogPage }) => {
  // Arrange
  await expect(catalogPage.productPrices.first()).toBeVisible();

  // Act
  const prices = await catalogPage.productPrices.all();

  // Assert
  expect(prices.length).toBeGreaterThan(0);

  for (const price of prices) {
    await expect(price).toHaveText(/^\$\d+\.\d{2}$/);
  }
});

// test('Every product has a nonempty name')
// test('Every product image loads successfully')
// test('Every product has a positive price')
// test('Out-of-stock products display an availability indicator')
// test('The product detail price matches the catalog price')
// test('Navigating back from product details restores the catalog state')
