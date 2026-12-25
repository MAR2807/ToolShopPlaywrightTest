import { type Locator, type Page } from '@playwright/test';

export class CartPage {
  readonly productTitles: Locator;
  readonly proceedButton: Locator;

  constructor(private readonly page: Page) {
    this.productTitles = page.getByTestId('product-title');
    this.proceedButton = page.getByTestId('proceed-1');
  }

  private rowFor(product: string) {
    return this.page.getByRole('row').filter({ has: this.productTitles.filter({ hasText: product }) });
  }

  quantityFor(product: string) {
    return this.rowFor(product).getByTestId('product-quantity');
  }

  async remove(product: string) {
    await this.rowFor(product).locator('a.btn-danger').click();
  }
}
