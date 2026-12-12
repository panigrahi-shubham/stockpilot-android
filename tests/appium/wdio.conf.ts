/**
 * Appium + WebdriverIO configuration for StockPilot B2B (Android, UiAutomator2).
 *
 *   npm test                                  # full suite on the first adb device
 *   npm run test:smoke                        # only tests tagged @smoke
 *   ANDROID_SERIAL=emulator-5556 npm test     # pick a device
 *   APP_PATH=../../app-release.apk npm test   # install this APK when the session starts
 *
 * Appium runs from this package's node_modules (started by @wdio/appium-service),
 * so `npm ci` is the only setup: no global Appium or driver install.
 */
const appPath = process.env.APP_PATH;

export const config: WebdriverIO.Config = {
  runner: 'local',
  tsConfigPath: './tsconfig.json',
  specs: ['./tests/**/*.e2e.ts'],
  maxInstances: 1, // one device → run serially

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:udid': process.env.ANDROID_SERIAL,
      ...(appPath ? { 'appium:app': appPath } : {}),
      'appium:appPackage': 'com.stockpilot.b2b',
      'appium:appActivity': '.MainActivity',
      // Each test resets app data itself (support/app.ts → freshStart).
      'appium:noReset': true,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 240,
      'appium:uiautomator2ServerLaunchTimeout': 120_000,
      'appium:uiautomator2ServerInstallTimeout': 120_000,
      'appium:adbExecTimeout': 60_000,
    },
  ],

  logLevel: 'warn',
  bail: 0,
  waitforTimeout: 10_000,
  connectionRetryTimeout: 180_000,
  connectionRetryCount: 1,

  services: [
    [
      'appium',
      {
        logPath: './appium-logs',
        appiumStartTimeout: 60_000,
      },
    ],
  ],

  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    timeout: 180_000,
    retries: 0, // flaky tests get fixed, not retried
  },

  reporters: [
    'spec',
    ['junit', { outputDir: './test-results', outputFileFormat: ({ cid }: { cid: string }) => `junit-${cid}.xml` }],
  ],

  before: async function () {
    // React Native testIDs are resource-ids with no package prefix. Without this setting,
    // UiAutomator2 rewrites `id=login-email-input` to `com.stockpilot.b2b:id/login-email-input`.
    await driver.updateSettings({ disableIdLocatorAutocompletion: true });
  },

  /** Keep a screenshot and the view hierarchy of every failure for the CI report. */
  afterTest: async function (test, _context, { passed }) {
    if (passed) return;
    const { mkdir, writeFile } = await import('node:fs/promises');
    const name = `${test.parent} -- ${test.title}`.replace(/[^\w.-]+/g, '_').slice(0, 150);
    await mkdir('./test-results/failures', { recursive: true });
    await browser.saveScreenshot(`./test-results/failures/${name}.png`).catch(() => {});
    await writeFile(`./test-results/failures/${name}.xml`, await browser.getPageSource().catch(() => '')).catch(() => {});
  },
};
