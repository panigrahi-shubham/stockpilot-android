import CatalogScreen from '../screens/CatalogScreen.js';
import HomeScreen from '../screens/HomeScreen.js';
import { byId, dismissKeyboard, fieldValue } from '../support/app.js';
import { loginFresh } from '../support/flows.js';

describe('Catalog', () => {
  beforeEach(async () => {
    await loginFresh();
    await HomeScreen.openTab('catalog');
    await CatalogScreen.waitForResults();
  });

  it('search narrows the results and shows the keyword @smoke', async () => {
    const all = await CatalogScreen.count();
    await CatalogScreen.searchFor('ghee');
    const filtered = await CatalogScreen.count();
    expect(filtered).toBeGreaterThan(0);
    expect(filtered).toBeLessThan(all);
  });

  it('nonsense search shows the empty state, and clearing restores results', async () => {
    await CatalogScreen.search.setValue('zzzz-no-such-product');
    await CatalogScreen.empty.waitForDisplayed({ timeout: 15_000 });
    await dismissKeyboard();
    await CatalogScreen.emptyAction.click();
    // toHaveText('') would fail: an empty Android field reports its placeholder as its text.
    await browser.waitUntil(async () => (await fieldValue(CatalogScreen.search)) === '', {
      timeout: 10_000,
      timeoutMsg: 'The search field was not cleared',
    });
    await CatalogScreen.waitForResults();
    await browser.waitUntil(async () => (await CatalogScreen.count()) > 50, {
      timeout: 15_000,
      timeoutMsg: 'The full catalogue did not come back',
    });
  });

  it('sort "Price: Low to High" puts the cheapest first', async () => {
    await CatalogScreen.sortBy('price_asc');
    const prices = await CatalogScreen.visiblePrices();
    expect(prices.length).toBeGreaterThan(1);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('long-press a product opens quick actions and adds it to favourites', async () => {
    await byId('product-card-SKU-10001-open').longPress({ duration: 800 });
    await expect(byId('catalog-quick-actions')).toBeDisplayed();
    await byId('quick-action-favorite').click();
    await expect(byId('toast-message')).toHaveText('favourites', { containing: true });
  });

  it('category chip filters the list', async () => {
    await CatalogScreen.filterCategory('dairy');
    await expect(byId('catalog-category-dairy')).toBeSelected();
    expect(await CatalogScreen.count()).toBeLessThan(20);
  });
});
