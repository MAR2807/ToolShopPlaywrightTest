import { test, expect } from '../../fixtures';

test('A failed search clears stale products and a retry restores matching results', async ({ page, catalogPage }) => {
  await page.goto('/');
  await expect(catalogPage.productNames.first()).toBeVisible();
  const endpoint = '**/products/search';
  await page.route(endpoint, route => route.fulfill({ status: 500, json: { message: 'Search unavailable' } }));
  await catalogPage.searchInput.fill('Combination Pliers');
  const failure = page.waitForResponse(endpoint);
  await catalogPage.searchSubmit.click();
  expect((await failure).status()).toBe(500);
  await expect(page.getByTestId('no-results')).toBeVisible();
  await expect(catalogPage.productNames).toHaveCount(0);

  await page.unroute(endpoint);
  await catalogPage.searchInput.fill('Combination Pliers');
  await catalogPage.searchSubmit.click();
  await expect(catalogPage.productNames).toHaveText(['Combination Pliers']);
  await expect(page.getByTestId('no-results')).toBeHidden();
});

for (const { resource, endpoint } of [
  { resource: 'categories', endpoint: '**/categories/tree' },
  { resource: 'brands', endpoint: '**/brands' },
]) {
  test(`Shoppers can open a product when ${resource} fail to load`, async ({ page, catalogPage, productDetailPage }) => {
    await page.route(endpoint, route => route.fulfill({ status: 503, json: { message: 'Service unavailable' } }));
    const failure = page.waitForResponse(endpoint);
    await page.goto('/');
    expect((await failure).status()).toBe(503);
    const missingFilter = resource === 'categories'
      ? catalogPage.categoryCheckbox('Hammer')
      : catalogPage.brandCheckbox('ForgeFlex Tools');
    await expect(catalogPage.productNames.first()).toBeVisible();
    await expect(missingFilter).toHaveCount(0);
    await catalogPage.clickItemByName('Combination Pliers');
    await expect(productDetailPage.pageTitle).toHaveText('Combination Pliers');
  });
}

// test('A products API 500 response displays an error')
// test('An empty products response displays an empty catalog')
// test('A loading indicator appears while products are loading')
// test('A failed product image displays a fallback')
