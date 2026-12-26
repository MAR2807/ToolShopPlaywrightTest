import { test, expect } from './fixtures';

test('Product details agree with the search result', async ({ request, pliers }) => {
  const response = await request.get('/products/' + pliers.id);
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    id: pliers.id, name: 'Combination Pliers', price: pliers.price, category: { name: 'Pliers' },
  });
});

test('Category and price filters together return only Bolt Cutters', async ({ request, pliers }) => {
  const response = await request.get('/products', {
    params: { by_category: pliers.category.id, between: 'price,21,100' },
  });
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    total: 1,
    data: [{ name: 'Bolt Cutters', price: 48.41, category: { id: pliers.category.id } }],
  });
});
