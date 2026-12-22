import { test, expect } from '../../fixtures';


test.beforeEach(async ({ page }) => {
  await page.goto('/');
});


test.describe('catalogTest', () => {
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


  test('Searching filters the catalog results', async ({ page, catalogPage }) => {
    // Arrange
    const searchTerm = 'Combination Pliers';

    // Act
    await catalogPage.searchInput.fill(searchTerm);
    await catalogPage.searchSubmit.click();

    // Assert
    await expect(page.getByRole('heading', { name: /Searched for: Combination Pliers/ })).toBeVisible();
    await expect(catalogPage.productNames.filter({ hasText: searchTerm }).first()).toBeVisible();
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



  test('Pagination moves between catalog pages', async ({ catalogPage }) => {
    // Arrange
    await expect(catalogPage.productNames.first()).toBeVisible();
    const firstPageNames = await catalogPage.productNames.allTextContents();

    // Act
    await catalogPage.nextPage.click();

    // Assert
    await expect.poll(() => catalogPage.productNames.allTextContents()).not.toEqual(firstPageNames);
    const secondPageNames = await catalogPage.productNames.allTextContents();

    // Act
    await catalogPage.previousPage.click();

    // Assert
    await expect.poll(() => catalogPage.productNames.allTextContents()).toEqual(firstPageNames);
    expect(secondPageNames).not.toEqual(firstPageNames);
  });

  
})