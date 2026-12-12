import { byId, dismissKeyboard } from '../support/app.js';

class OtpScreen {
  get root() { return byId('otp-screen'); }
  get smsText() { return byId('otp-sms-text'); }
  get firstBox() { return byId('otp-input-0'); }
  get verify() { return byId('otp-verify-button'); }
  get error() { return byId('otp-error'); }

  /**
   * The fake SMS banner slides in about 2 s after the screen opens and hides after 8 s.
   * Wait for it, then pull the 6-digit code out of the message.
   */
  async readOtpFromSms(): Promise<string> {
    await this.smsText.waitForDisplayed({ timeout: 15_000 });
    const text = await this.smsText.getText();
    const otp = text.match(/\b\d{6}\b/)?.[0];
    if (!otp) throw new Error(`No OTP found in SMS: "${text}"`);
    return otp;
  }

  /** Typing all 6 digits into the first box spreads them across the boxes (like SMS autofill). */
  async enter(otp: string) {
    await this.firstBox.setValue(otp);
    await dismissKeyboard();
    await this.verify.click();
  }
}

export default new OtpScreen();
