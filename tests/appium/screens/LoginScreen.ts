import { byId, dismissKeyboard, PASSWORD, scrollAboveFooter, waitForAttribute } from '../support/app.js';

class LoginScreen {
  get root() { return byId('login-screen'); }
  get email() { return byId('login-email-input'); }
  get password() { return byId('login-password-input'); }
  get submit() { return byId('login-submit-button'); }
  get remember() { return byId('login-remember-checkbox'); }
  get errorBanner() { return byId('login-error-message'); }
  get emailError() { return byId('login-email-input-error'); }
  get passwordError() { return byId('login-password-input-error'); }
  get onboardingSkip() { return byId('onboarding-skip-button'); }

  /** Onboarding only appears on a fresh install: skip it if it is there. */
  async skipOnboardingIfShown() {
    // Wait for either entry screen, so a startup failure is not silently ignored.
    await browser.waitUntil(async () => (await this.onboardingSkip.isDisplayed()) || (await this.root.isDisplayed()), {
      timeout: 30_000,
      timeoutMsg: 'Neither onboarding nor login appeared after launch',
    });
    if (await this.onboardingSkip.isDisplayed()) await this.onboardingSkip.click();
    await expect(this.root).toBeDisplayed();
  }

  async login(email: string, password = PASSWORD, opts: { remember?: boolean } = {}) {
    await this.type(this.email, email);
    await expect(this.email).toHaveText(email);
    await this.type(this.password, password);
    if (opts.remember) {
      await scrollAboveFooter(this.remember, 'login-scroll');
      if ((await this.remember.getAttribute('checked')) !== 'true') await this.remember.click();
      await waitForAttribute(this.remember, 'checked');
    }
    await scrollAboveFooter(this.submit, 'login-scroll');
    await this.submit.click();
  }

  private async type(field: ChainablePromiseElement, value: string) {
    await scrollAboveFooter(field, 'login-scroll');
    await field.click();
    await waitForAttribute(field, 'focused');
    await field.setValue(value);
    await dismissKeyboard();
  }
}

export default new LoginScreen();
