# StockPilot Appium suite (WebdriverIO)

Appium 4 + WebdriverIO 10 tests for the StockPilot Android app. They cover the
same cases as the [Mobilewright suite](../mobilewright/), with the same screen
object names, so you can compare the two tools side by side.

## Run it

You need Node 24, the Android SDK (`ANDROID_HOME` set, `adb` on the path), and a
booted emulator or a connected device with StockPilot installed.

```bash
npm ci                       # WebdriverIO, Appium and the UiAutomator2 driver
npm run typecheck
npm run test:smoke           # tests tagged @smoke
npm test                     # every test
npx wdio run ./wdio.conf.ts --spec ./tests/02-catalog.e2e.ts   # one file
```

| Environment variable | What it does |
|---|---|
| `ANDROID_SERIAL` | Device to use when more than one is connected, e.g. `emulator-5556` |
| `APP_PATH` | Install this APK when the session starts |

Results go to `test-results/`: JUnit XML, plus a screenshot and the view
hierarchy (`.xml`) of every failed test. The Appium server log is in `appium-logs/`.

## Layout

```
wdio.conf.ts          capabilities, Appium service, reporters, failure evidence
support/app.ts        locators (byId, byText), fresh start, keyboard, W3C swipe, scrolling
support/flows.ts      fresh install → login → OTP → Home
screens/              LoginScreen, OtpScreen, HomeScreen, CatalogScreen, CartScreen
tests/                01-login, 02-catalog, 03-cart-checkout
```

## Things worth knowing

- **Locators.** A React Native `testID` is the Android `resource-id`, with no
  package prefix. The config turns on the UiAutomator2 setting
  `disableIdLocatorAutocompletion` so that `$('id=login-email-input')` works.
- **Off-screen elements are not found.** UiAutomator2 only sees what is on
  screen, so `scrollAboveFooter()` swipes until the element appears and sits
  clear of the fixed header and footer.
- **Text fields.** Use `toHaveText()` for an Android text field's value;
  `toHaveValue()` reads a web property and does not apply in a native context.
  An **empty** field reports its placeholder as its text, so check for an empty
  field with `fieldValue()`, which treats the placeholder as empty.
- **Gestures** use W3C pointer actions (`swipeWithin()`) and WebdriverIO's
  `longPress()` and `swipe()`.
- **No retries.** A flaky test gets fixed, not retried.

## Appium vs Mobilewright in this repo

| | Mobilewright | Appium + WebdriverIO |
|---|---|---|
| Find by testID | `screen.getByTestId('x')` | `$('id=x')` |
| Waiting | automatic on every action | `waitForDisplayed`, `waitUntil`, matcher `wait` option |
| Off-screen elements | `scrollIntoViewIfNeeded()` | swipe until found (`scrollAboveFooter`) |
| Native alert | `getByRole('button', { name })` | UiSelector on `android.widget.Button` text |
| Fresh install | `device.clearAppData()` | `mobile: clearApp` |
| Hardware Back | `screen.pressButton('BACK')` | `driver.back()` |
