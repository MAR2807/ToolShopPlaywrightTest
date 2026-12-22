import { type Locator, type Page } from '@playwright/test';

export class CatalogPage {
  readonly page: Page;
  readonly productNames: Locator;
  readonly productPrices: Locator;
  readonly searchInput: Locator;
  readonly searchSubmit: Locator;
  readonly sortSelect: Locator;
  readonly minPriceSlider: Locator;
  readonly nextPage: Locator;
  readonly previousPage: Locator;


  constructor(page: Page) {
    this.page = page;
    this.productNames = page.getByTestId('product-name');
    this.productPrices = page.getByTestId('product-price');
    this.searchInput = page.getByTestId('search-query');
    this.searchSubmit = page.getByTestId('search-submit');
    this.sortSelect = page.getByTestId('sort');
    this.minPriceSlider = page.getByRole('slider').nth(0);
    this.nextPage = page.getByTestId('pagination-next');
    this.previousPage = page.getByTestId('pagination-prev');
  }

  async clickItemByName(itemName: string): Promise<void> {
    await this.productNames.filter({ hasText: itemName }).click();
  }

  categoryCheckbox(categoryName: string): Locator {
    return this.page.getByRole('checkbox', { name: categoryName, exact: true });
  }

  brandCheckbox(brandName: string): Locator {
    return this.page.getByRole('checkbox', { name: brandName, exact: true });
  }
}