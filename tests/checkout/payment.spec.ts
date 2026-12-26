import { test, expect } from './checkoutFixtures';
import type { Payment } from '../../pages/checkout/paymentPage';

const bank = { method: 'bank-transfer', bank: 'Test Bank', holder: 'Alex Smith', account: '123456789' } as const;
const card = {
  method: 'credit-card', number: '4111-1111-1111-1111', holder: 'Alex Smith',
  expiry: `12/${new Date().getFullYear() + 2}`, cvv: '123',
} as const;
const gift = { method: 'gift-card', number: 'TEST1234GIFT5678', code: 'A123' } as const;

const validPayments: Payment[] = [
  { method: 'cash-on-delivery' },
  bank,
  card,
  { method: 'buy-now-pay-later', months: 3 },
  gift,
];

const invalidPayments = [
  {
    title: 'Missing bank account number',
    payment: { ...bank, account: '' },
    error: 'Account number must be numeric.',
  },
  {
    title: 'Malformed credit card number',
    payment: { ...card, number: '4111-1111-1111' },
    error: 'Invalid card number format.',
  },
  {
    title: 'Short gift card number',
    payment: { ...gift, number: 'TEST1234' },
    error: 'Please enter a valid gift card number: exactly 16 letters and/or digits.',
  },
];

test.describe('Guest payments', { tag: '@guest' }, () => {
  for (const payment of validPayments) {
    test(`Guest receives an invoice using ${payment.method}`, async ({ guestPayment: paymentPage }) => {
      await test.step('Check payment details', async () => {
        await paymentPage.fillPaymentDetails(payment);
        await paymentPage.finishButton.click();
        await expect(paymentPage.successMessage).toHaveText('Payment was successful');
      });

      await test.step('Confirm the order and verify the invoice number', async () => {
        await paymentPage.confirmOrder();
        await expect(paymentPage.orderConfirmation).toBeVisible();
        await expect(paymentPage.orderConfirmation).toContainText(/INV-\d+/);
      });
    });
  }

  for (const { title, payment, error } of invalidPayments) {
    test(`${title} blocks payment`, async ({ guestPayment: paymentPage }) => {
      await paymentPage.fillPaymentDetails(payment);
      await expect(paymentPage.validationError).toHaveText(error);
      await expect(paymentPage.finishButton).toBeDisabled();
    });
  }
});
