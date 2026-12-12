import CartScreen from '../screens/CartScreen.js';
import CatalogScreen from '../screens/CatalogScreen.js';
import HomeScreen from '../screens/HomeScreen.js';
import { alertButton, byId, byText, scrollAboveFooter } from '../support/app.js';
import { loginFresh } from '../support/flows.js';

const SKU = 'SKU-10001'; // Annapurna Gold Sona Masoori Rice 25 kg: in stock, MOQ 2 (ADD puts 2 in the cart)

async function raiseQty(times: number) {
  const plus = CartScreen.item(SKU).plus;
  await scrollAboveFooter(plus, 'cart-scroll');
  for (let i = 0; i < times; i++) await plus.click();
}

describe('Cart & checkout', () => {
  beforeEach(async () => {
    await loginFresh();
    await HomeScreen.openTab('catalog');
    await CatalogScreen.waitForResults();
    await CatalogScreen.addProduct(SKU);
    // The toast disappears after 3.5 s: assert it straight away.
    await expect(byId('toast-message')).toHaveText('to cart', { containing: true });
  });

  it('coupon below minimum shows a helpful error, then applies after raising quantity', async () => {
    await CartScreen.open();
    await CartScreen.applyCoupon('B2B10');
    await expect(CartScreen.couponError).toHaveText('more to use this code', { containing: true });

    await raiseQty(4);
    await expect(CartScreen.item(SKU).qty).toHaveText(/^\d+$/);
    await CartScreen.applyCoupon('B2B10');
    await expect(CartScreen.couponStatus).toHaveText('You save', { containing: true });
  });

  it('swipe left deletes an item and the empty state appears', async () => {
    await CartScreen.open();
    await CartScreen.swipeDelete(SKU);
    await expect(CartScreen.empty).toBeDisplayed();
  });

  it('checkout validates the delivery step @smoke', async () => {
    await CartScreen.open();
    await raiseQty(2);
    await scrollAboveFooter(CartScreen.checkout, 'cart-scroll');
    await expect(CartScreen.checkout).toBeEnabled();
    await CartScreen.checkout.click();

    await expect(byId('checkout-step-0-active')).toBeDisplayed();
    await byId('checkout-continue-button').click();
    await expect(byId('checkout-step-1-active')).toBeDisplayed();

    await byId('checkout-continue-button').click();
    await expect(byId('checkout-delivery-date-error')).toHaveText('Select a delivery date');
    await expect(byId('checkout-slot-error')).toHaveText('Select a delivery slot');
    await expect(byId('checkout-slot-evening')).toBeDisabled();
  });

  it('Android back on checkout asks "Leave checkout?"', async () => {
    await CartScreen.open();
    await raiseQty(2);
    await scrollAboveFooter(CartScreen.checkout, 'cart-scroll');
    await CartScreen.checkout.click();

    await expect(byId('checkout-screen')).toBeDisplayed();
    await driver.back();
    await expect(byText('Leave checkout?')).toBeDisplayed();
    await alertButton('Stay').click();
    await expect(byId('checkout-screen')).toBeDisplayed();
  });
});
