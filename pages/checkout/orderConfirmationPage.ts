import { type Locator, type Page } from '@playwright/test';

export class OrderConfirmationPage {
  readonly confirmation: Locator;

  constructor(page: Page) {
    this.confirmation = page.locator('#order-confirmation');
  }
}
