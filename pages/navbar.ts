import { type Locator, type Page } from '@playwright/test';


export class Navbar {
  navHome: Locator;
  navCategories: Locator;
  navContact: Locator;
  navSignIn: Locator;
  navLanguageSelect: Locator;
  navLanguageDropDown: Locator;
  navMenu: Locator;
  navCart: Locator;

  constructor(page: Page) {
    this.navHome = page.getByTestId('nav-home');
    this.navCategories = page.getByTestId('nav-categories');
    this.navContact = page.getByTestId('nav-contact');
    this.navSignIn = page.getByTestId('nav-sign-in');
    this.navLanguageSelect = page.getByTestId('language-select');
    this.navLanguageDropDown = page.getByRole('menu', { name: 'Select language' });
    this.navMenu = page.locator('[data-test="nav-menu"]');
    this.navCart = page.getByTestId('nav-cart');

  }


}
