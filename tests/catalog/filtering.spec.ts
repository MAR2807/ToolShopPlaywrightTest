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
  // Arrange
  await expect(catalogPage.productPrices.first()).toBeVisible();
  const initialPrices = await catalogPage.productPrices.allTextContents();
  const initialMinValue = await catalogPage.minPriceSlider.getAttribute('aria-valuenow');
  if (initialMinValue === null) {
    throw new Error('Price slider minimum value was not available');
  }

  // Act
  for (let step = 0; step < 14; step++) {
    await catalogPage.minPriceSlider.press('ArrowRight');
  }

  const minValue = await catalogPage.minPriceSlider.getAttribute('aria-valuenow');
  if (minValue === null) {
    throw new Error('Updated price slider minimum value was not available');
  }
  const minPrice = Number(minValue);

  // Assert
  expect(minPrice).toBeGreaterThan(Number(initialMinValue));
  await expect.poll(async () => {
    const displayedPrices = await catalogPage.productPrices.allTextContents();
    return displayedPrices.length > 0
      && displayedPrices.every((price) => Number(price.replace('$', '')) >= minPrice);
  }).toBe(true);

  const prices = await catalogPage.productPrices.allTextContents();
  expect(prices.length).toBeGreaterThan(0);
  expect(prices).not.toEqual(initialPrices);
  for (const price of prices) {
    expect(Number(price.replace('$', ''))).toBeGreaterThanOrEqual(minPrice);
  }
});

// test('Deselecting a category restores the catalog')
// test('Deselecting a brand restores the catalog')
// test('Selecting multiple categories returns products from any selected category')
// test('Maximum price excludes more expensive products')
// test('Products fall within both selected price limits')
// test('Products priced exactly at either limit are included')
// test('Selecting a parent category selects its subcategories')
