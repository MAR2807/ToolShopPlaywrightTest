import { type Locator, type Page } from '@playwright/test';

export type UserCredentials = {
  email: string;
  password: string;
};

export class LoginPage {
  emailField: Locator;
  passwordField: Locator;
  submitButton: Locator;

  constructor(page: Page) {
    this.emailField = page.getByTestId('email');
    this.passwordField = page.getByTestId('password');
    this.submitButton = page.getByTestId('login-submit');
  }

  async login(credentials: UserCredentials): Promise<void> {
    await this.emailField.fill(credentials.email);
    await this.passwordField.fill(credentials.password);
    await this.submitButton.click();
  }
}
