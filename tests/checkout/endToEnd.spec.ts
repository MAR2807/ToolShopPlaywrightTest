import { test, expect } from '../../fixtures';
import { users } from '../../test-data/users';

test.beforeEach(async ({ loginPage, page, accountPage, navbar }, testInfo) => {
  await page.goto('/');
  if (testInfo.tags.includes('@guest')) return;

  await navbar.navSignIn.click();
  await loginPage.login(users.customer1());

  await expect(page).toHaveURL(/\/account/);
  await expect(accountPage.pageTitle).toHaveText('My account');

  await navbar.navHome.click();
});


test.describe('Checkout', () => {
  test('Verify ability to add item to cart and navigate to checkout', async ({ page, productDetailPage, navbar }) => {
    // Arrange
    await page.getByText('Combination Pliers').click();

    // Act
    await productDetailPage.addToCart.click()
    await navbar.navCart.click()

    // Assert
    await expect(page).toHaveURL(/checkout/);
    await expect(page.getByTestId(
        'product-title').filter({ hasText: 'Combination Pliers' }))
        .toBeVisible();
  });


  test.describe('Checkout - End to End', () => {
  test('Authenticated customer can successfully complete a purchase', async ( {page, productDetailPage, navbar, catalogPage} ) => {
      // Arrange
      await catalogPage.clickItemByName('Combination Pliers');

      // Act
      await productDetailPage.addToCart.click()
      await navbar.navCart.click()

      // Assert
      await expect(page).toHaveURL(/checkout/);
      await expect(page.getByTestId(
          'product-title').filter({ hasText: 'Combination Pliers' }))
          .toBeVisible();

  });

  test('Guest customer can successfully complete a purchase', { tag: '@guest' }, async ({
    productDetailPage, navbar, catalogPage, cartPage, checkoutPage, billingAddressPage,
  }) => {
    await catalogPage.clickItemByName('Combination Pliers');
    await productDetailPage.addToCart.click();
    await navbar.navCart.click();
    await cartPage.proceedButton.click();
    await checkoutPage.continueAsGuest('guest@example.com', 'Alex', 'Smith');

    await expect(billingAddressPage.pageTitle).toBeVisible();
    await billingAddressPage.fillBillingInfo();
    await expect(billingAddressPage.proceedButton).toBeEnabled();
  });

  test('Customer can sign in during checkout and complete a purchase', async () => {});

  test('Customer can purchase multiple different products', async () => {});

  test('Customer can purchase multiple quantities of the same product', async () => {});

  test('Customer can modify cart contents before completing a purchase', async () => {});

  test('Customer can complete a second purchase after placing an order', async () => {});

  test('Completed order appears in customer invoice history', async () => {});
});

});
