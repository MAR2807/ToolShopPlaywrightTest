import { type Locator, type Page } from '@playwright/test';

export type Payment =
  | { method: 'cash-on-delivery' }
  | { method: 'bank-transfer'; bank: string; holder: string; account: string }
  | { method: 'credit-card'; number: string; expiry: string; cvv: string; holder: string }
  | { method: 'gift-card'; number: string; code: string }
  | { method: 'buy-now-pay-later'; months: 3 | 6 | 9 | 12 };

export class PaymentPage {
  readonly paymentMethod: Locator;
  readonly successMessage: Locator;
  readonly finishButton: Locator;
  readonly confirmButton: Locator;
  readonly orderConfirmation: Locator;
  readonly validationError: Locator;

  constructor(private readonly page: Page) {
    this.paymentMethod = page.getByTestId('payment-method');
    this.successMessage = page.getByTestId('payment-success-message');
    this.finishButton = page.getByTestId('finish');
    this.confirmButton = this.finishButton.filter({ hasText: /^\s*Confirm\s*$/ });
    this.orderConfirmation = page.locator('#order-confirmation');
    this.validationError = page.locator('form').filter({ has: this.paymentMethod }).locator('.alert-danger');
  }

  async selectPaymentByName(name: Payment['method']) {
    await this.paymentMethod.selectOption(name);
  }

  async fillPaymentDetails(payment: Payment) {
    await this.selectPaymentByName(payment.method);
    const page = this.page;
    switch (payment.method) {
      case 'bank-transfer': {
        await page.getByTestId('bank_name').fill(payment.bank);
        await page.getByTestId('account_name').fill(payment.holder);
        const account = page.getByTestId('account_number');
        await account.focus();
        await account.fill(payment.account);
        await account.blur();
        break;
      }
      case 'credit-card':
        await page.getByTestId('credit_card_number').fill(payment.number);
        await page.getByTestId('expiration_date').fill(payment.expiry);
        await page.getByTestId('cvv').fill(payment.cvv);
        await page.getByTestId('card_holder_name').fill(payment.holder);
        break;
      case 'gift-card':
        await page.getByTestId('gift_card_number').fill(payment.number);
        await page.getByTestId('validation_code').fill(payment.code);
        break;
      case 'buy-now-pay-later':
        await page.getByTestId('monthly_installments').selectOption(String(payment.months));
        break;
    }
  }

  async payWithCashOnDelivery() {
    await this.selectPaymentByName('cash-on-delivery');
    await this.finishButton.click();
  }

  async confirmOrder() {
    await this.confirmButton.click();
  }
}
