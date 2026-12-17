import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { PushSubscriptionDto } from '@thelever-app/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberFinishedExperience } from '../../src/feedback/feedback-request-state.ts';
import { DailyScreen } from '../../src/daily/daily-screen.tsx';
import type { BrowserNotices, NoticesHere } from '../../src/reminder/browser-notices.tsx';
import type { RoomApi } from '../../src/room/room-api.ts';
import { HomeScreen } from '../../src/screens/home-screen.tsx';
import { SettingsScreen } from '../../src/settings/settings-screen.tsx';
import { dailyDilemma } from '../league/league-fixtures.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';

/** Test data: how the browser of the tests takes the notices. */
const SUBSCRIPTION: PushSubscriptionDto = {
  endpoint: 'https://push.example/device-1',
  keys: { p256dh: 'p256dh-of-the-device', auth: 'auth-of-the-device' },
};

/** Test data: the public key of the room server. */
const PUBLIC_KEY = 'TestVapidPublicKey';

/** A browser that takes notices, or not, and answers the question for them as the test says. */
function aBrowser(
  here: NoticesHere = 'available',
  answer: NotificationPermission = 'granted',
): BrowserNotices {
  return {
    here: () => here,
    ask: vi.fn(async () => answer),
    subscribe: vi.fn(async () => SUBSCRIPTION),
  };
}

/** The room server, where voting today's classic dilemma offers the daily reminder or not. */
function aRoomServer(offerReminder: boolean, overrides: Partial<RoomApi> = {}): RoomApi {
  return fakeRoomApi({
    dailyDilemmas: async () => [dailyDilemma()],
    castDailyVote: async () => ({
      dilemmas: [
        dailyDilemma({
          yours: {
            optionId: 'lie',
            worldPrediction: [
              { optionId: 'lie', share: 50 },
              { optionId: 'truth', share: 50 },
            ],
            world: { shown: false, answers: 1, needed: 5 },
          },
        }),
      ],
      offerReminder,
    }),
    dailyReminder: vi.fn(async () => ({ on: false, publicKey: PUBLIC_KEY })),
    turnOnDailyReminder: vi.fn(async () => undefined),
    ...overrides,
  });
}

/** On the screen of today's classic dilemma, the vote and the prediction. */
async function voteTodaysDilemma(api: RoomApi, notices: BrowserNotices) {
  const rendered = await renderAtRoute(<DailyScreen />, {
    api,
    notices,
    at: '/daily/classic',
    path: '/daily/:ambience',
  });
  fireEvent.click(await screen.findByRole('radio', { name: 'Mentir por él' }));
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Ver cómo votó el mundo' }));
  await screen.findByTestId('daily-result');
  return rendered;
}

describe('The offer of the daily reminder', () => {
  it('should offer it after the vote, and turn it on with the clock and the language of the device', async () => {
    // Arrange
    const api = aRoomServer(true);
    const notices = aBrowser();
    const { t } = await voteTodaysDilemma(api, notices);
    const offer = screen.getByRole('dialog', { name: t('dailyReminder.offer.title') });

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('dailyReminder.offer.turnOn') }));

    // Assert
    expect(offer.textContent).toContain(t('dailyReminder.offer.text'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(notices.subscribe).toHaveBeenCalledWith(PUBLIC_KEY);
    expect(api.turnOnDailyReminder).toHaveBeenCalledWith({
      subscription: SUBSCRIPTION,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: 'es',
    });
  });

  it('should leave it off with «Ahora no»', async () => {
    // Arrange
    const api = aRoomServer(true);
    const notices = aBrowser();
    const { t } = await voteTodaysDilemma(api, notices);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('dailyReminder.offer.notNow') }));

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(notices.ask).not.toHaveBeenCalled();
    expect(api.turnOnDailyReminder).not.toHaveBeenCalled();
  });

  it.each([
    ['the room server does not offer it', false, aBrowser()],
    ['the browser never takes notices', true, aBrowser('unavailable')],
  ])('should not offer it when %s', async (_, offerReminder, notices) => {
    // Act
    await voteTodaysDilemma(aRoomServer(offerReminder), notices);

    // Assert
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('should say how to add the app to the home screen on an iPhone, without asking the browser', async () => {
    // Arrange
    const api = aRoomServer(true);
    const notices = aBrowser('not-on-the-home-screen');
    const { t } = await voteTodaysDilemma(api, notices);

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('dailyReminder.offer.turnOn') }));

    // Assert
    const told = await screen.findByRole('dialog', { name: t('dailyReminder.iphone.title') });
    expect(told.textContent).toContain(t('dailyReminder.iphone.text'));
    expect(notices.ask).not.toHaveBeenCalled();
    expect(api.turnOnDailyReminder).not.toHaveBeenCalled();
  });

  it('should say that the browser blocks the notices when it refuses them', async () => {
    // Arrange
    const api = aRoomServer(true);
    const { t } = await voteTodaysDilemma(api, aBrowser('available', 'denied'));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('dailyReminder.offer.turnOn') }));

    // Assert
    const told = await screen.findByRole('dialog', { name: t('dailyReminder.blocked.title') });
    expect(told.textContent).toContain(t('dailyReminder.blocked.text'));
    expect(api.turnOnDailyReminder).not.toHaveBeenCalled();
  });

  it('should say it failed, and stay open, when the room server does not keep it', async () => {
    // Arrange
    const api = aRoomServer(true, {
      turnOnDailyReminder: vi.fn(() => Promise.reject(new Error('down'))),
    });
    const { t } = await voteTodaysDilemma(api, aBrowser());

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('dailyReminder.offer.turnOn') }));

    // Assert
    expect(await screen.findByText(t('roomErrors.unknown'))).toBeDefined();
    expect(screen.getByRole('dialog', { name: t('dailyReminder.offer.title') })).toBeDefined();
  });
});

describe('The daily reminder in Settings', () => {
  it('should show it on as the room server keeps it, and turn it off', async () => {
    // Arrange
    const turnOffDailyReminder = vi.fn(async () => undefined);
    const api = fakeRoomApi({
      dailyReminder: async () => ({ on: true, publicKey: PUBLIC_KEY }),
      turnOffDailyReminder,
    });
    const { t } = await renderAtRoute(<SettingsScreen />, { api, notices: aBrowser() });
    const reminder = screen.getByRole('switch', { name: t('dailyReminder.settings.title') });
    await waitFor(() => expect((reminder as HTMLInputElement).checked).toBe(true));

    // Act
    fireEvent.click(reminder);

    // Assert
    await waitFor(() => expect((reminder as HTMLInputElement).checked).toBe(false));
    expect(turnOffDailyReminder).toHaveBeenCalled();
    expect(reminder.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('should turn it on', async () => {
    // Arrange
    const api = aRoomServer(false);
    const { t } = await renderAtRoute(<SettingsScreen />, { api, notices: aBrowser() });
    const reminder = screen.getByRole('switch', { name: t('dailyReminder.settings.title') });
    await waitFor(() => expect((reminder as HTMLInputElement).disabled).toBe(false));

    // Act
    fireEvent.click(reminder);

    // Assert
    await waitFor(() => expect((reminder as HTMLInputElement).checked).toBe(true));
    expect(api.turnOnDailyReminder).toHaveBeenCalled();
  });

  it('should say that the browser blocks the notices, and stay off', async () => {
    // Arrange
    const api = aRoomServer(false);
    const { t } = await renderAtRoute(<SettingsScreen />, {
      api,
      notices: aBrowser('available', 'denied'),
    });
    const reminder = screen.getByRole('switch', { name: t('dailyReminder.settings.title') });
    await waitFor(() => expect((reminder as HTMLInputElement).disabled).toBe(false));

    // Act
    fireEvent.click(reminder);

    // Assert
    expect(
      await screen.findByRole('dialog', { name: t('dailyReminder.blocked.title') }),
    ).toBeDefined();
    expect((reminder as HTMLInputElement).checked).toBe(false);
  });

  it.each([
    ['the room server sends no notices', aBrowser(), null],
    ['the browser never takes notices', aBrowser('unavailable'), PUBLIC_KEY],
  ])('should not show it when %s', async (_, notices, publicKey) => {
    // Arrange
    const dailyReminder = vi.fn(async () => ({ on: false, publicKey }));
    const { t } = await renderAtRoute(<SettingsScreen />, {
      api: fakeRoomApi({ dailyReminder }),
      notices,
    });

    // Act
    await screen.findByRole('switch', { name: t('sound.label') });

    // Assert
    await waitFor(() =>
      expect(screen.queryByRole('switch', { name: t('dailyReminder.settings.title') })).toBeNull(),
    );
  });
});

describe('A notice of the daily reminder', () => {
  it('should open the home, which tells the room server and drops the mark of the address', async () => {
    // Arrange
    const dailyReminderOpened = vi.fn(async () => undefined);

    // Act
    const { location } = await renderAtRoute(<HomeScreen />, {
      api: fakeRoomApi({ dailyReminderOpened }),
      at: '/app?from=daily-reminder',
    });

    // Assert
    await waitFor(() => expect(dailyReminderOpened).toHaveBeenCalledTimes(1));
    expect(location()).toBe('/app');
  });
});

describe('The feedback request after the daily dilemma', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should ask for feedback after the vote, when the device finished a game before', async () => {
    // Arrange
    rememberFinishedExperience('TestGame');
    const feedbackOffered = vi.fn(async () => undefined);

    // Act
    const { t } = await voteTodaysDilemma(aRoomServer(false, { feedbackOffered }), aBrowser());

    // Assert
    expect(await screen.findByRole('dialog', { name: t('feedback.title') })).toBeTruthy();
    expect(feedbackOffered).toHaveBeenCalledWith('daily-result');
  });

  it('should not ask for feedback when the vote offers the daily reminder', async () => {
    // Arrange
    rememberFinishedExperience('TestGame');

    // Act
    const { t } = await voteTodaysDilemma(aRoomServer(true), aBrowser());

    // Assert
    expect(screen.getByRole('dialog', { name: t('dailyReminder.offer.title') })).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: t('feedback.title') })).toBeNull();
  });
});
