import HomeScreen from '../screens/HomeScreen.js';
import LoginScreen from '../screens/LoginScreen.js';
import OtpScreen from '../screens/OtpScreen.js';
import { alertButton, byId, byText, freshStart, relaunch, scrollAboveFooter, USERS } from '../support/app.js';

describe('Login & OTP', () => {
  beforeEach(async () => {
    await freshStart();
    await LoginScreen.skipOnboardingIfShown();
  });

  it('empty form shows both field errors', async () => {
    await LoginScreen.submit.click();
    await expect(LoginScreen.emailError).toHaveText('Email is required');
    await expect(LoginScreen.passwordError).toHaveText('Password is required');
  });

  it('wrong password shows the error banner', async () => {
    await LoginScreen.login(USERS.buyer, 'wrong123');
    await scrollAboveFooter(LoginScreen.errorBanner, 'login-scroll');
    await expect(LoginScreen.errorBanner).toHaveText('Incorrect email or password', { containing: true });
  });

  it('locked account cannot sign in', async () => {
    await LoginScreen.login(USERS.locked);
    await scrollAboveFooter(LoginScreen.errorBanner, 'login-scroll');
    await expect(LoginScreen.errorBanner).toHaveText(/locked/i);
  });

  it('wrong OTP, then the OTP from the SMS banner signs in @smoke', async () => {
    await LoginScreen.login(USERS.buyer);
    await OtpScreen.root.waitForDisplayed({ timeout: 20_000 });

    const code = await OtpScreen.readOtpFromSms();
    await OtpScreen.enter('000000');
    await expect(OtpScreen.error).toHaveText('Incorrect OTP', { containing: true });

    await OtpScreen.enter(code);
    await HomeScreen.waitForLoaded();
    await expect(HomeScreen.title).toHaveText('Ravi', { containing: true });
  });

  it('"Remember me" pre-fills the email after an app restart', async () => {
    await LoginScreen.login(USERS.buyer, undefined, { remember: true });
    await OtpScreen.enter(await OtpScreen.readOtpFromSms());
    await HomeScreen.waitForLoaded();

    // Log out through the native alert.
    await HomeScreen.openTab('account');
    const logout = byId('account-row-logout');
    await scrollAboveFooter(logout, 'account-scroll');
    await logout.click();
    await expect(byText('Log out?')).toBeDisplayed();
    await alertButton('Log out').click();
    await expect(LoginScreen.root).toBeDisplayed();

    await relaunch();
    await expect(LoginScreen.email).toHaveText(USERS.buyer, { wait: 15_000 });
  });
});
