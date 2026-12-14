import { useTranslation } from 'react-i18next';
import { deviceTimeZone } from '../daily/device-day.ts';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { useBrowserNotices } from './browser-notices.tsx';

/** Why the browser takes no notices: what the sheet that follows explains. */
export type ReminderRefusal = 'not-on-the-home-screen' | 'blocked';

/**
 * How turning the daily reminder on ended: on, refused by the device, or left as it was because
 * the player closed the question of the browser without answering.
 */
export type TurnedOn = 'on' | ReminderRefusal | 'unanswered';

/**
 * Turns the daily reminder on from a touch of the player: the browser asks for the notices first,
 * within that touch, as Safari requires; then it subscribes, and the room server keeps how to
 * reach it, with the clock and the language of the device. Throws if the room server fails.
 */
export function useTurnOnTheDailyReminder(): () => Promise<TurnedOn> {
  const api = useRoomApi();
  const notices = useBrowserNotices();
  const { i18n } = useTranslation();
  return async () => {
    if (notices.here() === 'not-on-the-home-screen') return 'not-on-the-home-screen';
    const permission = await notices.ask();
    if (permission === 'denied') return 'blocked';
    if (permission !== 'granted') return 'unanswered';
    const { publicKey } = await api.dailyReminder();
    if (publicKey === null) throw new Error('The room server sends no notices');
    await api.turnOnDailyReminder({
      subscription: await notices.subscribe(publicKey),
      timeZone: deviceTimeZone(),
      language: deviceLanguage(i18n),
    });
    return 'on';
  };
}
