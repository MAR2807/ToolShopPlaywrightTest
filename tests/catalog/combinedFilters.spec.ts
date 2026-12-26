import { test, expect } from '../../fixtures';

test.beforeEach(async ({ page, catalogPage }) => {
  await page.goto('/');
  await expect(catalogPage.productNames.first()).toBeVisible();
});

test('Category and minimum price narrow the catalog to matching products', async ({ page, catalogPage }) => {
  const pliers = catalogPage.categoryCheckbox('Pliers');
  await pliers.check();
  await expect(page.getByTestId('filter_completed')).toBeVisible();
  await expect(catalogPage.productNames.filter({ hasText: 'Combination Pliers' })).toBeVisible();
  await expect(catalogPage.productNames.filter({ hasText: 'Bolt Cutters' })).toBeVisible();

  await catalogPage.minPriceSlider.press('PageUp');
  await expect(catalogPage.minPriceSlider).toHaveAttribute('aria-valuenow', '21');
  await expect(pliers).toBeChecked();
  await expect(catalogPage.productNames).toHaveText(['Bolt Cutters']);
  await expect(catalogPage.productPrices).toHaveText(['$48.41']);
});

test('Removing an incompatible category preserves the minimum price', async ({ page, catalogPage }) => {
  const hammer = catalogPage.categoryCheckbox('Hammer');
  await hammer.check();
  await expect(catalogPage.productNames.first()).toHaveText(/hammer/i);
  await catalogPage.minPriceSlider.press('PageUp');
  await expect(page.getByTestId('no-results')).toBeVisible();
  await expect(catalogPage.productNames).toHaveCount(0);

  await hammer.uncheck();
  await expect(catalogPage.productNames.first()).toBeVisible();
  await expect(page.getByTestId('no-results')).toBeHidden();
  await expect(catalogPage.minPriceSlider).toHaveAttribute('aria-valuenow', '21');
  const prices = await catalogPage.productPrices.allTextContents();
  expect(prices.length).toBeGreaterThan(0);
  for (const price of prices) {
    expect(Number(price.replace('$', ''))).toBeGreaterThanOrEqual(21);
  }
});

// test('Category and brand filters return products matching both')
// test('Searching within a category returns only matching products')
// test('Sorting preserves the selected category')
// test('Sorting preserves search results')
// test('Price and brand filters return products matching both')
// test('Clearing a search preserves category filters')
// test('Changing pages preserves active filters and sorting')
