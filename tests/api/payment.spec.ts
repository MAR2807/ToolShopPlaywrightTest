import { test, expect } from './fixtures';

const giftCard = { gift_card_number: 'TEST1234GIFT5678', validation_code: 'A123' };

test('Payment check accepts a correctly formatted gift card', async ({ request }) => {
  const response = await request.post('/payment/check', {
    data: { payment_method: 'gift-card', payment_details: giftCard },
  });
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ message: 'Payment was successful' });
});

for (const [field, value] of [['gift_card_number', 'TOOSHORT'], ['validation_code', 'A12']] as const) {
  test(`Payment check rejects a short ${field}`, async ({ request }) => {
    const response = await request.post('/payment/check', {
      data: { payment_method: 'gift-card', payment_details: { ...giftCard, [field]: value } },
    });
    expect(response.status()).toBe(422);
    const { errors } = await response.json();
    expect(Object.keys(errors)).toEqual(['payment_details.' + field]);
  });
}
