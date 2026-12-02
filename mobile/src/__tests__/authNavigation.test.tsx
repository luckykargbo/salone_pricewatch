import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import AccountCommodities from '@/app/account/commodities';
import AccountComplete from '@/app/account/complete';
import AccountDistrict from '@/app/account/district';
import AccountNotifications from '@/app/account/notifications';
import AccountProfile from '@/app/account/profile';
import Alerts from '@/app/(tabs)/alerts';
import Explore from '@/app/(tabs)/explore';
import Home from '@/app/(tabs)/home';
import Prices from '@/app/(tabs)/prices';
import Profile from '@/app/(tabs)/profile';
import TabsLayout from '@/app/(tabs)/_layout';
import Callback from '@/app/auth/callback';
import CreateAccount from '@/app/auth/create-account';
import ForgotPassword from '@/app/auth/forgot-password';
import ResetPassword from '@/app/auth/reset-password';
import SignIn from '@/app/auth/sign-in';
import VerifyEmail from '@/app/auth/verify-email';
import About from '@/app/about';
import Help from '@/app/help';
import Index from '@/app/index';
import Onboarding from '@/app/onboarding/index';
import AnnouncementDetail from '@/app/announcements/[announcementId]';
import NotificationsIndex from '@/app/notifications/index';
import NotificationPreferences from '@/app/notifications/preferences';
import NotificationSubscriptions from '@/app/notifications/subscriptions';
import CommodityDetail from '@/app/prices/[commodityId]';
import PriceForecasts from '@/app/prices/forecasts';
import PriceIntelligence from '@/app/prices/intelligence';
import MyComplaints from '@/app/complaints/index';
import SubmitComplaint from '@/app/complaints/submit';
import MyPriceReports from '@/app/reports/index';
import SubmitPriceReport from '@/app/reports/submit';
import AppSettings from '@/app/settings/index';
import PrivacySecurity from '@/app/settings/privacy';
import Welcome from '@/app/welcome/index';
import RootLayout from '@/app/_layout';
import { STORAGE_KEYS } from '@/constants/app';
import { getSupabaseClient } from '@/services/supabase/client';

import { createFakeSupabase, FakeSupabase, SESSION } from './helpers/fakeSupabase';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('./helpers/memoryAsyncStorage'),
);
jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react');
  const { Text } = require('react-native');
  return {
    Ionicons: ({ name }: { name: string }) => ReactLib.createElement(Text, null, name),
  };
});
jest.mock('react-native-svg', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  const Stub = ({ children }: { children?: React.ReactNode }) =>
    ReactLib.createElement(View, null, children);
  return {
    __esModule: true,
    default: Stub,
    Svg: Stub,
    Circle: Stub,
    Defs: Stub,
    LinearGradient: Stub,
    Path: Stub,
    Rect: Stub,
    Stop: Stub,
  };
});
jest.mock('@/services/supabase/client', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('@/services/notifications/notificationPermission', () => ({
  getNotificationPermission: jest.fn(async () => 'denied'),
  requestNotificationPermission: jest.fn(async () => 'denied'),
}));

const ROUTES = {
  _layout: RootLayout,
  index: Index,
  'onboarding/index': Onboarding,
  'welcome/index': Welcome,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/home': Home,
  '(tabs)/prices': Prices,
  '(tabs)/explore': Explore,
  '(tabs)/alerts': Alerts,
  '(tabs)/profile': Profile,
  'announcements/[announcementId]': AnnouncementDetail,
  'notifications/index': NotificationsIndex,
  'notifications/preferences': NotificationPreferences,
  'notifications/subscriptions': NotificationSubscriptions,
  'prices/intelligence': PriceIntelligence,
  'prices/forecasts': PriceForecasts,
  'prices/[commodityId]': CommodityDetail,
  'settings/index': AppSettings,
  'settings/privacy': PrivacySecurity,
  'reports/index': MyPriceReports,
  'reports/submit': SubmitPriceReport,
  'complaints/index': MyComplaints,
  'complaints/submit': SubmitComplaint,
  about: About,
  help: Help,
  'auth/sign-in': SignIn,
  'auth/create-account': CreateAccount,
  'auth/forgot-password': ForgotPassword,
  'auth/reset-password': ResetPassword,
  'auth/verify-email': VerifyEmail,
  'auth/callback': Callback,
  'account/profile': AccountProfile,
  'account/district': AccountDistrict,
  'account/commodities': AccountCommodities,
  'account/notifications': AccountNotifications,
  'account/complete': AccountComplete,
};

let fake: FakeSupabase;

async function open(initialUrl: string, guest = true) {
  await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, 'true');
  if (guest) await AsyncStorage.setItem(STORAGE_KEYS.USER_ACCESS_MODE, 'guest');
  await renderRouter(ROUTES, { initialUrl });
}

const expectPath = (path: string) => waitFor(() => expect(screen).toHavePathname(path));
const press = async (name: string) => {
  const buttons = await screen.findAllByRole('button', { name });
  await fireEvent.press(buttons[buttons.length - 1]);
};
const type = async (label: string, value: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), value);

beforeEach(async () => {
  await AsyncStorage.clear();
  fake = createFakeSupabase();
  (getSupabaseClient as jest.Mock).mockReturnValue(fake);
});

describe('public access', () => {
  it('sends first-time visitors to onboarding', async () => {
    await renderRouter(ROUTES, { initialUrl: '/' });
    await expectPath('/onboarding');
  });

  it('opens Home for guests even while session restoration hangs', async () => {
    fake.state.restores = false;
    await open('/');
    await expectPath('/home');
  });

  it('waits for session restoration before choosing Welcome', async () => {
    fake.state.restores = false;
    await open('/', false);
    expect(screen).toHavePathname('/');
    await act(async () => fake.emit('INITIAL_SESSION', SESSION));
    await expectPath('/home');
  });

  it.each(['/home', '/prices', '/explore', '/alerts', '/profile'])(
    'keeps %s open to guests',
    async (path) => {
      await open(path);
      await expectPath(path);
      expect(screen.queryByText(/^Sign in to (manage|choose|set up|view)/)).toBeNull();
    },
  );

  it('lets a citizen continue as guest from sign in', async () => {
    await open('/welcome', false);
    await press('Sign In');
    await expectPath('/auth/sign-in');
    await press('Continue as Guest');
    await expectPath('/home');
  });
});

describe('protected screens', () => {
  it.each(['profile', 'district', 'commodities', 'notifications', 'complete'])(
    'asks guests to sign in for /account/%s',
    async (name) => {
      await open(`/account/${name}`);
      expect(await screen.findByText(/^Sign in to /)).toBeTruthy();
      expect(fake.from).not.toHaveBeenCalled();
    },
  );

  it('returns to the requested screen after sign in, with Home beneath it', async () => {
    await open('/alerts');
    await press('Choose My Alerts');
    await expectPath('/account/notifications');
    await press('Sign In');
    await expectPath('/auth/sign-in');
    await type('Email address', 'citizen@example.com');
    await type('Password', 'market2026');
    await press('Sign In');
    await expectPath('/account/notifications');
    expect(await screen.findByText('What would you like to hear about?')).toBeTruthy();
    await press('Go back');
    await expectPath('/home');
  });

  it('shows an account error with retry instead of failing', async () => {
    fake.state.initialSession = SESSION;
    fake.state.rowError = { message: 'relation does not exist' };
    await open('/account/profile');
    expect(await screen.findByText('Account unavailable')).toBeTruthy();
    fake.state.rowError = null;
    await press('Try Again');
    expect(await screen.findByDisplayValue('Test Citizen')).toBeTruthy();
  });
});

describe('sign in and sign out', () => {
  it('validates before contacting the server', async () => {
    await open('/auth/sign-in');
    await press('Sign In');
    expect(await screen.findByText('Enter your email address.')).toBeTruthy();
    expect(fake.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('shows a safe message for wrong credentials', async () => {
    fake.auth.signInWithPassword.mockResolvedValueOnce({ error: { code: 'invalid_credentials' } });
    await open('/auth/sign-in');
    await type('Email address', 'citizen@example.com');
    await type('Password', 'wrong');
    await press('Sign In');
    expect(await screen.findByText('The email address or password is incorrect.')).toBeTruthy();
    expect(screen).toHavePathname('/auth/sign-in');
  });

  it('ignores repeat presses while submitting', async () => {
    let finish = (_: { error: unknown }) => {};
    fake.auth.signInWithPassword.mockImplementationOnce(
      () => new Promise((resolve) => (finish = resolve)),
    );
    await open('/auth/sign-in');
    await type('Email address', 'citizen@example.com');
    await type('Password', 'market2026');
    const signInButtons = await screen.findAllByRole('button', { name: 'Sign In' });
    const firstSubmit = fireEvent.press(signInButtons[signInButtons.length - 1]);
    await waitFor(() => expect(fake.auth.signInWithPassword).toHaveBeenCalledTimes(1));
    await fireEvent(screen.getByLabelText('Password'), 'submitEditing');
    expect(fake.auth.signInWithPassword).toHaveBeenCalledTimes(1);
    await act(async () => finish({ error: { code: 'invalid_credentials' } }));
    await firstSubmit;
  });

  it('signs out to public Home', async () => {
    fake.state.initialSession = SESSION;
    await open('/profile');
    await press('Sign Out');
    await expectPath('/home');
    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('registration', () => {
  it('registers, then shows verification instructions', async () => {
    await open('/auth/create-account');
    await type('Full name', 'Aminata Kamara');
    await type('Email address', 'Aminata@Example.com');
    await type('Password', 'market2026');
    await type('Confirm password', 'market2026');
    await fireEvent.press(screen.getByRole('checkbox'));
    await press('Create Account');
    await expectPath('/auth/verify-email');
    expect(screen.getByText(/aminata@example.com/)).toBeTruthy();
  });

  it('blocks registration without agreement', async () => {
    await open('/auth/create-account');
    await press('Create Account');
    expect(await screen.findByText('You must agree before creating an account.')).toBeTruthy();
    expect(fake.auth.signUp).not.toHaveBeenCalled();
  });
});

describe('emailed links', () => {
  it('verifies an email once and starts account setup', async () => {
    await open('/auth/callback?code=signup-code');
    expect(await screen.findByText('Email verified')).toBeTruthy();
    expect(fake.auth.exchangeCodeForSession).toHaveBeenCalledTimes(1);
    await press('Set Up My Account');
    await expectPath('/account/profile');
    expect(await screen.findByText('Account setup — step 1 of 4')).toBeTruthy();
  });

  it('explains an expired verification link', async () => {
    await open('/auth/callback?error=access_denied&error_code=otp_expired');
    expect(await screen.findByText(/has expired or has already been used/)).toBeTruthy();
    expect(fake.auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it('ignores session tokens supplied in a link', async () => {
    await open('/auth/callback#access_token=attacker&refresh_token=attacker');
    expect(await screen.findByText('We could not complete verification')).toBeTruthy();
    expect(fake.auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it('resets a password from a recovery link', async () => {
    await open('/auth/reset-password?code=recovery-code');
    await type('New password', 'newmarket2026');
    await type('Confirm new password', 'newmarket2026');
    await press('Update Password');
    expect(await screen.findByText('Password updated')).toBeTruthy();
    expect(fake.auth.updateUser).toHaveBeenCalledWith({ password: 'newmarket2026' });
  });

  it('refuses the reset form without a recovery session', async () => {
    fake.state.initialSession = SESSION;
    await open('/auth/reset-password');
    expect(await screen.findByText('This reset link cannot be used')).toBeTruthy();
  });

  it('gives neutral feedback when a reset is requested', async () => {
    await open('/auth/forgot-password');
    await type('Email address', 'nobody@example.com');
    await press('Send Reset Link');
    expect(await screen.findByText(/If an account exists/)).toBeTruthy();
  });
});

describe('account setup', () => {
  it('saves profile, district, commodities and notifications in order', async () => {
    fake.state.initialSession = SESSION;
    await open('/account/profile?flow=setup');
    await press('Save and Continue');

    await expectPath('/account/district');
    await fireEvent.changeText(await screen.findByLabelText('Search districts'), 'kono');
    await fireEvent.press(screen.getByRole('radio', { name: 'Kono' }));
    await press('Save and Continue');

    await expectPath('/account/commodities');
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'Rice' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Cement' }));
    await press('Save and Continue');

    await expectPath('/account/notifications');
    await fireEvent(
      await screen.findByLabelText('Price movement alerts'),
      'valueChange',
      true,
    );
    // Denied permission never blocks the citizen.
    expect(await screen.findByText(/Notifications are turned off/)).toBeTruthy();
    await press('Save and Continue');

    await expectPath('/account/complete');
    expect(await screen.findByText(/District: Kono. Commodities followed: 2/)).toBeTruthy();
    expect(fake.state.row).toMatchObject({
      district_code: 'kono',
      commodity_ids: ['rice', 'cement'],
      notify_price_movements: true,
      setup_completed_at: expect.any(String),
    });
    await press('Go to Home');
    await expectPath('/home');
  });

  it('can be skipped', async () => {
    fake.state.initialSession = SESSION;
    await open('/account/notifications?flow=setup');
    await press('Skip for Now');
    await expectPath('/account/complete');
  });

  it('stays on the screen and reports a failed save', async () => {
    fake.state.initialSession = SESSION;
    await open('/account/commodities');
    await screen.findByRole('checkbox', { name: 'Rice' });
    fake.state.rowError = { message: 'denied' };
    await press('Save');
    expect(await screen.findByText(/not available right now/)).toBeTruthy();
    expect(screen).toHavePathname('/account/commodities');
  });
});
