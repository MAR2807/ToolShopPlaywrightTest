import { test, expect } from '../../fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Searching filters the catalog results', async ({ page, catalogPage }) => {
  // Arrange
  const searchTerm = 'Combination Pliers';

  // Act
  await catalogPage.searchInput.fill(searchTerm);
  await catalogPage.searchSubmit.click();

  // Assert
  await expect(page.getByRole('heading', { name: /Searched for: Combination Pliers/ })).toBeVisible();
  await expect(catalogPage.productNames.filter({ hasText: searchTerm }).first()).toBeVisible();
});

// test('Searching for a nonexistent product displays a no-results message')
// test('Clearing a search restores the original catalog')
// test('Partial product names return matching products')
// test('Search is case-insensitive')
// test('Search ignores leading and trailing spaces')
// test('Submitting an empty search displays the full catalog')
// test('Pressing Enter submits the search')
// test('Searching for special characters handles them as literal text')
