import { type Locator, type Page } from '@playwright/test';

export class CartPage {
  readonly productTitles: Locator;
  readonly proceedButton: Locator;

  constructor(page: Page) {
    this.productTitles = page.getByTestId('product-title');
    this.proceedButton = page.getByTestId('proceed-1');
  }
}
