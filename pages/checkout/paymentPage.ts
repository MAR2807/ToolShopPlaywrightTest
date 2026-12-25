import { type Locator, type Page } from '@playwright/test';

export class PaymentPage {
  readonly paymentMethod: Locator;
  readonly successMessage: Locator;
  readonly finishButton: Locator;

  constructor(page: Page) {
    this.paymentMethod = page.getByTestId('payment-method');
    this.successMessage = page.getByTestId('payment-success-message');
    this.finishButton = page.getByTestId('finish');
  }
}
