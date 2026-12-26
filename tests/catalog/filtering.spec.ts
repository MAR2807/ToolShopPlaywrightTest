import { test, expect } from '../../fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Selecting a category filters the catalog', async ({ catalogPage }) => {
  // Arrange
  const productNames = catalogPage.productNames;

  // Act
  await catalogPage.categoryCheckbox('Hammer').check();

  // Assert
  await expect(productNames.first()).toHaveText(/hammer/i);
  const count = await productNames.count();
  expect(count).toBeGreaterThan(0);

  for (const productName of await productNames.all()) {
    await expect(productName).toContainText(/hammer/i);
  }
});

test('Selecting a brand filters the catalog', async ({ catalogPage }) => {
  // Arrange
  await expect(catalogPage.productNames.first()).toBeVisible();
  const initialNames = await catalogPage.productNames.allTextContents();
  const brand = catalogPage.brandCheckbox('ForgeFlex Tools');

  // Act
  await brand.check();

  // Assert
  await expect(brand).toBeChecked();
  await expect.poll(() => catalogPage.productNames.allTextContents()).not.toEqual(initialNames);
  await expect(catalogPage.productNames.first()).toBeVisible();
});

test('Price range filters out products below the selected minimum', async ({ catalogPage }) => {
  await expect(catalogPage.productPrices.first()).toBeVisible();
  const initial = await catalogPage.productPrices.allTextContents();
  expect(initial.some(price => Number(price.replace('$', '')) < 21)).toBe(true);

  await catalogPage.minPriceSlider.press('PageUp');
  await expect(catalogPage.minPriceSlider).toHaveAttribute('aria-valuenow', '21');

  await expect.poll(async () => {
    const prices = await catalogPage.productPrices.allTextContents();
    return prices.length > 0 && prices.every(price => Number(price.replace('$', '')) >= 21);
  }).toBe(true);
});

// test('Deselecting a category restores the catalog')
// test('Deselecting a brand restores the catalog')
// test('Selecting multiple categories returns products from any selected category')
// test('Maximum price excludes more expensive products')
// test('Products fall within both selected price limits')
// test('Products priced exactly at either limit are included')
// test('Selecting a parent category selects its subcategories')
