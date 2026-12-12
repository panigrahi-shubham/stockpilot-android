import { byId, rupees, scrollAboveFooter } from '../support/app.js';

type Sort = 'relevance' | 'price_asc' | 'price_desc' | 'rating' | 'discount';

class CatalogScreen {
  get root() { return byId('catalog-screen'); }
  get search() { return byId('catalog-search-input'); }
  get resultsCount() { return byId('catalog-results-count'); }
  get skeleton() { return byId('catalog-skeleton'); }
  get empty() { return byId('catalog-empty'); }
  get emptyAction() { return byId('catalog-empty-action'); }

  /** Wait until the skeleton is gone and the results line is final. */
  async waitForResults() {
    await this.skeleton.waitForDisplayed({ reverse: true, timeout: 20_000 });
    await expect(this.resultsCount).not.toHaveText(/Searching/, { wait: 15_000 });
  }

  async searchFor(q: string) {
    await this.search.setValue(q);
    // 400 ms debounce + API latency: wait for the outcome, never sleep.
    await expect(this.resultsCount).toHaveText(`“${q}”`, { containing: true, wait: 15_000 });
    await this.waitForResults();
  }

  async count(): Promise<number> {
    return Number((await this.resultsCount.getText()).match(/\d+/)?.[0] ?? 0);
  }

  async sortBy(option: Sort) {
    await byId('catalog-sort-button').click();
    await byId(`catalog-sort-option-${option}`).click();
    await this.waitForResults();
  }

  async filterCategory(id: string) {
    await byId(`catalog-category-${id}`).click();
    await this.waitForResults();
  }

  /** Prices on screen, top to bottom. FlatLists render only what is visible. */
  async visiblePrices(): Promise<number[]> {
    // Java regex inside a UiSelector string: avoid backslashes, they need double escaping.
    const prices = await $$('android=new UiSelector().textMatches("^₹[0-9,]+([.][0-9]+)?$")').getElements();
    const out: number[] = [];
    for (const el of prices) out.push(rupees(await el.getText()));
    return out;
  }

  async addProduct(sku: string) {
    const add = byId(`product-add-${sku}`);
    await scrollAboveFooter(add, 'catalog-list');
    await add.click();
  }
}

export default new CatalogScreen();
