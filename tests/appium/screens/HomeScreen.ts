import { byId } from '../support/app.js';

class HomeScreen {
  get root() { return byId('home-screen'); }
  get title() { return byId('header-title'); }
  get promo() { return byId('promo-modal'); }
  get promoClose() { return byId('promo-modal-close'); }

  async waitForLoaded() {
    await browser.waitUntil(async () => (await this.root.isDisplayed()) || (await this.promo.isDisplayed()), {
      timeout: 20_000,
      timeoutMsg: 'Home did not load',
    });
    await this.dismissPromoIfShown();
    await expect(this.root).toBeDisplayed({ wait: 20_000 });
  }

  /**
   * The festive promo pop-up appears about 1.5 s after Home loads, half of the time
   * (QA Lab → "Random"). Robust tests handle it instead of hoping it does not show.
   */
  async dismissPromoIfShown() {
    const shown = await this.promoClose.waitForDisplayed({ timeout: 3500 }).catch(() => false);
    if (!shown) return;
    await this.promoClose.click();
    await this.promoClose.waitForDisplayed({ reverse: true });
  }

  async openTab(tab: 'home' | 'catalog' | 'scan' | 'orders' | 'account') {
    await byId(`tab-${tab}`).click();
  }
}

export default new HomeScreen();
