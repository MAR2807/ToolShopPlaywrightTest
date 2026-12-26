import { test as base, expect } from '../../fixtures';
import { users } from '../../test-data/users';

const pliers = 'Combination Pliers';
const secondProduct = 'Bolt Cutters';

type OrderFlow = {
  add: (product: string, quantity?: number) => Promise<void>;
  complete: (mode?: 'authenticated' | 'guest' | 'sign-in') => Promise<string>;
};

const test = base.extend<{ order: OrderFlow }>({
  order: async ({
    page, navbar, catalogPage, productDetailPage, cartPage, checkoutPage,
    loginPage, billingAddressPage, paymentPage,
  }, use) => {
    async function add(product: string, quantity = 1) {
      await test.step(`Add ${quantity} x ${product} and verify the cart`, async () => {
        await catalogPage.clickItemByName(product);
        for (let i = 1; i < quantity; i++) {
          await page.getByTestId('increase-quantity').click();
        }
        const added = page.waitForResponse(response =>
          response.request().method() === 'POST' && /\/carts\/[^/]+$/.test(response.url()));
        await productDetailPage.addToCart.click();
        expect((await added).ok()).toBeTruthy();
        await navbar.navCart.click();
        await expect(page).toHaveURL(/\/checkout/);
        await expect(cartPage.quantityFor(product)).toHaveValue(String(quantity));
      });
    }

    const complete: OrderFlow['complete'] = async (mode = 'authenticated') => {
      await test.step(`Continue checkout (${mode})`, async () => {
        await cartPage.proceedButton.click();
        if (mode === 'guest') {
          await checkoutPage.continueAsGuest('guest@example.com', 'Alex', 'Smith');
        } else {
          if (mode === 'sign-in') {
            await loginPage.login(users.customer1());
            await expect(navbar.navMenu).toBeVisible();
          }
          await page.getByTestId('proceed-2').click();
        }
      });

      await test.step('Enter the billing address and proceed to payment', async () => {
        await expect(billingAddressPage.pageTitle).toBeVisible();
        // A late account response can reset the form while the postcode lookup runs.
        const address = billingAddressPage.createBillingInfo();
        await expect(async () => {
          await billingAddressPage.fillBillingInfo();
          await expect(billingAddressPage.proceedButton).toBeEnabled({ timeout: 2000 });
          await expect(billingAddressPage.postalCodeField).toHaveValue(address.postalCode);
          await expect(billingAddressPage.houseNumberField).toHaveValue(address.houseNumber);
        }).toPass({ timeout: 8000 });
        await billingAddressPage.proceedButton.click();
      });

      await test.step('Pay with cash on delivery', async () => {
        await paymentPage.payWithCashOnDelivery();
      });

      return test.step('Confirm the order and verify the invoice number', async () => {
        await paymentPage.confirmOrder();
        await expect(paymentPage.orderConfirmation).toBeVisible();
        await expect(paymentPage.orderConfirmation).toContainText(/INV-\d+/);
        return (await paymentPage.orderConfirmation.innerText()).match(/INV-\d+/)![0];
      });
    };
    await use({ add, complete });
  },
});

test.beforeEach(async ({ loginPage, page, accountPage, navbar }, testInfo) => {
  await page.goto('/');
  if (testInfo.tags.includes('@guest') || testInfo.tags.includes('@sign-in-at-checkout')) return;
  await navbar.navSignIn.click();
  await loginPage.login(users.customer1());
  await expect(accountPage.pageTitle).toHaveText('My account');
  await navbar.navHome.click();
});

test.describe('Checkout', () => {
  test('Verify ability to add item to cart and navigate to checkout', async ({ order, cartPage }) => {
    await order.add(pliers);
    await expect(cartPage.productTitles).toHaveCount(1);
    await expect(cartPage.proceedButton).toBeEnabled();
  });

  test.describe('Checkout - End to End', () => {
    test('Authenticated customer can successfully complete a purchase', async ({ order }) => {
      await order.add(pliers);
      await order.complete();
    });

    test('Guest customer can successfully complete a purchase', { tag: '@guest' }, async ({ order }) => {
      await order.add(pliers);
      await order.complete('guest');
    });

    test('Customer can sign in during checkout and complete a purchase',
      { tag: '@sign-in-at-checkout' }, async ({ order }) => {
        await order.add(pliers);
        await order.complete('sign-in');
      });

    test('Customer can purchase multiple different products', async ({ order, navbar, cartPage }) => {
      await order.add(pliers);
      await navbar.navHome.click();
      await order.add(secondProduct);
      await expect(cartPage.productTitles).toHaveCount(2);
      await expect(cartPage.quantityFor(pliers)).toHaveValue('1');
      await order.complete();
    });

    test('Customer can purchase multiple quantities of the same product', async ({ order, cartPage }) => {
      await order.add(pliers, 3);
      await expect(cartPage.productTitles).toHaveCount(1);
      await order.complete();
    });

    test('Customer can modify cart contents before completing a purchase', async ({ order, navbar, cartPage }) => {
      await order.add(pliers);
      await navbar.navHome.click();
      await order.add(secondProduct);
      await test.step('Remove the second product and check the remaining cart', async () => {
        await cartPage.remove(secondProduct);
        await expect(cartPage.productTitles).toHaveCount(1);
        await expect(cartPage.quantityFor(pliers)).toHaveValue('1');
      });
      await order.complete();
    });

    test('Customer can complete a second purchase after placing an order', async ({ order, navbar, cartPage }) => {
      await order.add(pliers);
      const first = await order.complete();
      await expect(navbar.navCart).toBeHidden();
      await navbar.navHome.click();
      await order.add(secondProduct);
      await expect(cartPage.productTitles).toHaveCount(1);
      const second = await order.complete();
      expect(second).not.toBe(first);
    });

    test('Completed order appears in customer invoice history', async ({ order, page }) => {
      await order.add(pliers);
      const invoice = await order.complete();
      await test.step('Open the matching invoice and verify its product', async () => {
        await page.goto('/account');
        await page.getByTestId('nav-invoices').click();
        const row = page.getByRole('row').filter({ has: page.getByText(invoice, { exact: true }) });
        await row.getByRole('link').click();
        await expect(page.getByTestId('invoice-number')).toHaveValue(invoice);
        await expect(page.getByRole('row').filter({ hasText: pliers })).toBeVisible();
      });
    });
  });
});
