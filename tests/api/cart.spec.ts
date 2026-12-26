import { test, expect } from './fixtures';

test.beforeEach(async ({ request, cart, pliers }) => {
  const added = await request.post(cart, { data: { product_id: pliers.id, quantity: 1 } });
  expect(added.status()).toBe(200);
});

test('Cart persists the maximum quantity and removes the item', async ({ request, cart, pliers }) => {
  const update = await request.put(cart + '/product/quantity', {
    data: { product_id: pliers.id, quantity: 99 },
  });
  expect(update.status()).toBe(200);
  const saved = await request.get(cart);
  expect(saved.status()).toBe(200);
  expect((await saved.json()).cart_items).toMatchObject([{ product_id: pliers.id, quantity: 99 }]);

  const removal = await request.delete(cart + '/product/' + pliers.id);
  expect(removal.status()).toBe(204);
  const empty = await request.get(cart);
  expect(empty.status()).toBe(200);
  expect((await empty.json()).cart_items).toEqual([]);
});

for (const quantity of [0, 100]) {
  test(`Quantity ${quantity} is rejected without changing the cart`, async ({ request, cart, pliers }) => {
    const update = await request.put(cart + '/product/quantity', {
      data: { product_id: pliers.id, quantity },
    });
    expect(update.status()).toBe(422);
    expect((await update.json()).errors.quantity).toContainEqual(expect.any(String));
    const saved = await request.get(cart);
    expect(saved.status()).toBe(200);
    expect((await saved.json()).cart_items).toMatchObject([{ product_id: pliers.id, quantity: 1 }]);
  });
}
