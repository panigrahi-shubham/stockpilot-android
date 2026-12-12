/**
 * Shared Appium helpers. The Mobilewright suite has the same helpers in
 * tests/mobilewright/support/app.ts, so the two can be compared side by side.
 */
export const APP_ID = 'com.stockpilot.b2b';
export const PASSWORD = 'Pilot@123';

export const USERS = {
  buyer: 'buyer@stockpilot.in',
  approver: 'approver@stockpilot.in',
  slow: 'slow@stockpilot.in',
  glitch: 'glitch@stockpilot.in',
  newStore: 'newstore@stockpilot.in',
  locked: 'locked@stockpilot.in',
} as const;

/** A React Native testID is the Android resource-id (see docs/LOCATORS.md). */
export const byId = (testId: string) => $(`id=${testId}`);

/** Exact visible text, e.g. a native alert's title. */
export const byText = (text: string) => $(`android=new UiSelector().text("${text}")`);

/** A native alert button. Android may show button labels in upper case, so match ignoring case. */
export const alertButton = (label: string) =>
  $(`android=new UiSelector().className("android.widget.Button").textMatches("(?i)^${label}$")`);

/** Like a fresh install: wipe app data, then launch. Onboarding will show again. */
export async function freshStart() {
  await driver.terminateApp(APP_ID).catch(() => {});
  await driver.setOrientation('PORTRAIT').catch(() => {});
  await driver.execute('mobile: clearApp', { appId: APP_ID });
  await driver.activateApp(APP_ID);
}

/** Kill and relaunch without clearing data (persistence checks). */
export async function relaunch() {
  await driver.terminateApp(APP_ID).catch(() => {});
  await driver.activateApp(APP_ID);
}

/**
 * Hide the soft keyboard only when Android reports one. Pressing Back with no
 * keyboard open would navigate away from the screen instead.
 */
export async function dismissKeyboard() {
  if (await driver.isKeyboardShown()) await driver.hideKeyboard();
}

/** Wait for an Android attribute such as focused or checked to become "true". */
export async function waitForAttribute(el: ChainablePromiseElement, name: string, timeout = 10_000) {
  await browser.waitUntil(async () => (await el.getAttribute(name)) === 'true', {
    timeout,
    timeoutMsg: `Expected the element to have ${name}="true"`,
  });
}

/** Position and size of an element on screen. */
export async function rectOf(el: ChainablePromiseElement) {
  const { x, y } = await el.getLocation();
  const { width, height } = await el.getSize();
  return { x, y, width, height };
}

/**
 * Drag inside a scroll container with W3C pointer actions. Coordinates stay away
 * from fixed headers and footers so the gesture does not tap them.
 */
export async function swipeWithin(containerId: string, direction: 'up' | 'down' = 'up') {
  const box = await rectOf(byId(containerId));
  const { width, height } = await driver.getWindowSize();
  const top = Math.max(box.y, height * 0.15);
  const bottom = Math.min(box.y + box.height, height * 0.8);
  const x = Math.round(Math.min(width * 0.85, box.x + box.width * 0.85));
  const high = Math.round(top + (bottom - top) * 0.2);
  const low = Math.round(top + (bottom - top) * 0.8);
  await driver
    .action('pointer', { parameters: { pointerType: 'touch' } })
    .move({ x, y: direction === 'up' ? low : high })
    .down()
    .pause(100)
    .move({ duration: 500, x, y: direction === 'up' ? high : low })
    .up()
    .perform();
}

/**
 * Scroll until the element sits between the fixed header and footer.
 * UiAutomator2 only finds elements that are on screen, so a missing element
 * means "keep scrolling" (towards the end of the content by default).
 */
export async function scrollAboveFooter(el: ChainablePromiseElement, containerId: string, towards: 'end' | 'start' = 'end') {
  await dismissKeyboard();
  const { height } = await driver.getWindowSize();
  for (let attempt = 0; attempt < 10; attempt++) {
    if (await el.isDisplayed()) {
      const box = await rectOf(el);
      if (box.y >= height * 0.15 && box.y + box.height <= height * 0.78) return;
      await swipeWithin(containerId, box.y < height * 0.15 ? 'down' : 'up');
    } else {
      await swipeWithin(containerId, towards === 'end' ? 'up' : 'down');
    }
  }
  throw new Error(`${String(await el.selector)} could not be brought above the fixed footer.`);
}

/**
 * The text typed into an Android text field. When the field is empty, UiAutomator2
 * reports its placeholder (hint) as the text, so treat the placeholder as empty.
 */
export async function fieldValue(el: ChainablePromiseElement): Promise<string> {
  const text = await el.getText();
  const hint = await el.getAttribute('hint').catch(() => null);
  return hint && text === hint ? '' : text;
}

/** Parse "₹1,23,456.78" → 123456.78 */
export function rupees(text: string): number {
  return Number(text.replace(/[^\d.]/g, ''));
}
