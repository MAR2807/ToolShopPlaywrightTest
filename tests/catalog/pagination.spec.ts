import { test, expect } from '../../fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Pagination moves between catalog pages', async ({ catalogPage }) => {
  // Arrange
  await expect(catalogPage.productNames.first()).toBeVisible();
  const firstPageNames = await catalogPage.productNames.allTextContents();

  // Act
  await catalogPage.nextPage.click();

  // Assert
  await expect.poll(() => catalogPage.productNames.allTextContents()).not.toEqual(firstPageNames);
  const secondPageNames = await catalogPage.productNames.allTextContents();

  // Act
  await catalogPage.previousPage.click();

  // Assert
  await expect.poll(() => catalogPage.productNames.allTextContents()).toEqual(firstPageNames);
  expect(secondPageNames).not.toEqual(firstPageNames);
});

// test('Previous is disabled on the first page')
// test('Next is disabled on the last page')
// test('Clicking a page number opens that page')
// test('The current page number is highlighted')
// test('Products do not repeat across pages')
// test('Applying a filter resets pagination to page one')
// test('Searching from a later page returns to page one')
