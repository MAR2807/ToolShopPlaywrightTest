import { type Locator, type Page } from '@playwright/test';


export class Navbar {
  navHome: Locator;
  navCategories: Locator;
  navContact: Locator;
  navSignIn: Locator;
  navLanguageSelect: Locator;
  navLanguageDropDown: Locator;
  navMenu: Locator;

  constructor(page: Page) {
    this.navHome = page.getByTestId('[data-test="nav-home"]');
    this.navCategories = page.getByTestId('[data-test="nav-categories"]');
    this.navContact = page.getByTestId('[data-test="nav-contact"]');
    this.navSignIn = page.getByTestId('[data-test="nav-sign-in"]');
    this.navLanguageSelect = page.getByTestId('[data-test="language-select"]');
    this.navLanguageDropDown = page.getByRole('menu', { name: 'Select language' });
    this.navMenu = page.locator('[data-test="nav-menu"]');

  }


}