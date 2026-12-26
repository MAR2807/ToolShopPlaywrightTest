import { test as base, expect } from '@playwright/test';

type Product = {
  id: string;
  name: string;
  price: number;
  category: { id: string; name: string };
};

export const test = base.extend<{ pliers: Product; cart: string }>({
  pliers: async ({ request }, use) => {
    const response = await request.get('/products/search', { params: { q: 'Combination Pliers' } });
    expect(response.status()).toBe(200);
    const { data }: { data: Product[] } = await response.json();
    const product = data.find(item => item.name === 'Combination Pliers');
    if (!product) throw new Error('Expected Combination Pliers in the seeded catalog');
    await use(product);
  },

  cart: async ({ request }, use) => {
    const response = await request.post('/carts', { data: {} });
    expect(response.status()).toBe(201);
    const { id } = await response.json();
    expect(id).toMatch(/^[a-zA-Z0-9-]+$/);
    const path = '/carts/' + id;
    try {
      await use(path);
    } finally {
      const cleanup = await request.delete(path);
      expect(cleanup.status(), 'Delete the cart created by this test').toBe(204);
    }
  },
});

export { expect };
