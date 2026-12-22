import { type Locator, type Page } from '@playwright/test';

export class ProductDetailPage {
  readonly page: Page;
  pageTitle: Locator
  description: Locator
  addToCart: Locator
  addToCompare: Locator
  addToFavorites: Locator
  specificationsTitle: Locator
  relatedProducts: Locator
  image: Locator


  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.getByRole('heading', { level: 1 });
    this.description = page.locator('[data-test="product-description"]');
    this.addToCart = page.locator('[data-test="add-to-cart"]');
    this.addToCompare = page.locator('[data-test="add-to-compare"]');
    this.addToFavorites = page.locator('[data-test="add-to-favorites"]');
    this.specificationsTitle = page.locator('[data-test="specs-title"]');
    this.relatedProducts = page.getByRole('heading', { name: 'Related products' });
    this.image =page.getByRole('img', { name: 'Combination Pliers' });

  }




}