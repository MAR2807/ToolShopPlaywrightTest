import { type Locator, type Page } from '@playwright/test';

export class CheckoutPage {
  readonly pageTitle: Locator;

  constructor(private readonly page: Page) {
    this.pageTitle = page.getByTestId('page-title');
  }

  async continueAsGuest(email: string, firstName: string, lastName: string): Promise<void> {
    await this.page.getByRole('tab', { name: /guest/i }).click();
    await this.page.getByTestId('guest-email').fill(email);
    await this.page.getByTestId('guest-first-name').fill(firstName);
    await this.page.getByTestId('guest-last-name').fill(lastName);
    await this.page.getByTestId('guest-submit').click();
    await this.page.getByTestId('proceed-2-guest').click();
  }
}