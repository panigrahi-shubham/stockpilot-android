import HomeScreen from '../screens/HomeScreen.js';
import LoginScreen from '../screens/LoginScreen.js';
import OtpScreen from '../screens/OtpScreen.js';
import { freshStart, USERS } from './app.js';

/** Fresh install → skip onboarding → password → OTP from the SMS banner → Home (promo handled). */
export async function loginFresh(email: string = USERS.buyer) {
  await freshStart();
  await LoginScreen.skipOnboardingIfShown();
  await LoginScreen.login(email);
  await OtpScreen.root.waitForDisplayed({ timeout: 20_000 });
  await OtpScreen.enter(await OtpScreen.readOtpFromSms());
  await HomeScreen.waitForLoaded();
}
