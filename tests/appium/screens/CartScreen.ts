import { byId, rupees, scrollAboveFooter } from '../support/app.js';

class CartScreen {
  get root() { return byId('cart-screen'); }
  get couponInput() { return byId('cart-coupon-input'); }
  get couponApply() { return byId('cart-coupon-apply-button'); }
  get couponError() { return byId('cart-coupon-input-error'); }
  get couponStatus() { return byId('cart-coupon-status'); }
  /** Lives in the fixed footer bar, so it is always on screen: no scrolling needed. */
  get checkout() { return byId('cart-checkout-button'); }
  get empty() { return byId('cart-empty'); }

  item(sku: string, variant = 'single') {
    const id = `${sku}-${variant}`;
    return {
      row: byId(`cart-item-${id}`),
      qty: byId(`cart-item-qty-${id}-value`),
      plus: byId(`cart-item-qty-${id}-increment`),
      minus: byId(`cart-item-qty-${id}-decrement`),
      lineTotal: byId(`cart-item-line-total-${id}`),
      delete: byId(`cart-item-delete-${id}`),
    };
  }

  async open() {
    await byId('header-cart-button').click();
    await expect(this.root).toBeDisplayed();
  }

  async applyCoupon(code: string) {
    await scrollAboveFooter(this.couponInput, 'cart-scroll');
    await this.couponInput.setValue(code);
    await scrollAboveFooter(this.couponApply, 'cart-scroll');
    await this.couponApply.click();
  }

  async total(): Promise<number> {
    return rupees(await byId('cart-total').getText());
  }

  /** Swipe the row left to reveal the red Delete action, then tap it. */
  async swipeDelete(sku: string, variant = 'single') {
    const it = this.item(sku, variant);
    await browser.swipe({ direction: 'left', scrollableElement: it.row, percent: 0.8, duration: 400 });
    await it.delete.click();
  }
}

export default new CartScreen();
