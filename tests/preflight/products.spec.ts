import { test, expect } from '@playwright/test';

test('Laravel can read the seeded Combination Pliers product and category', async ({ request }) => {
  const response = await request.get('/products/search', {
    params: { q: 'Combination Pliers' },
    timeout: 5000,
  });
  expect(response.status(), 'Check API_BASE_URL and Laravel database connectivity').toBe(200);
  const { data } = await response.json();
  expect(data, 'Expected Sprint 5 seed data. Check the database and seeders.').toContainEqual(
    expect.objectContaining({
      name: 'Combination Pliers',
      category: expect.objectContaining({ name: 'Pliers' }),
    }),
  );
});
