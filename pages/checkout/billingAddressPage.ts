import { type Locator, type Page } from '@playwright/test';

export type BillingInfo = {
  country: string;
  postalCode: string;
  houseNumber: string;
  street: string;
  city: string;
  state: string;
};

export class BillingAddressPage {
  readonly pageTitle: Locator;
  readonly countryField: Locator;
  readonly postalCodeField: Locator;
  readonly houseNumberField: Locator;
  readonly streetField: Locator;
  readonly cityField: Locator;
  readonly stateField: Locator;
  readonly proceedButton: Locator;

  constructor(page: Page) {
    this.pageTitle = page.getByRole('heading', { name: 'Billing Address' });
    this.countryField = page.getByTestId('country');
    this.postalCodeField = page.getByTestId('postal_code');
    this.houseNumberField = page.getByTestId('house_number');
    this.streetField = page.getByTestId('street');
    this.cityField = page.getByTestId('city');
    this.stateField = page.getByTestId('state');
    this.proceedButton = page.getByTestId('proceed-3');
  }

  createBillingInfo(overrides: Partial<BillingInfo> = {}): BillingInfo {
    return {
      country: 'US',
      postalCode: '95014',
      houseNumber: '1',
      street: 'Apple Park Way',
      city: 'Cupertino',
      state: 'CA',
      ...overrides,
    };
  }

  async fillBillingInfo(info?: BillingInfo | null): Promise<void> {
    info ??= this.createBillingInfo();
    await this.countryField.selectOption(info.country);
    await this.postalCodeField.fill(info.postalCode);
    await this.houseNumberField.fill(info.houseNumber);
    await this.streetField.fill(info.street);
    await this.cityField.fill(info.city);
    await this.stateField.fill(info.state);
  }
}
