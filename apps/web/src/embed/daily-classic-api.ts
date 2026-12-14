import { DailyClassicDilemmaResponseDto } from '@thelever-app/protocol';
import type { DailyClassic } from './daily-widget.tsx';

/**
 * The classic daily dilemma of a day, from the public route of the room server: without a player,
 * a token or anything kept on the device.
 */
export function httpDailyClassic(
  realtimeUrl: string,
  send: typeof fetch = fetch,
): (day: string, language: string) => Promise<DailyClassic | null> {
  const base = realtimeUrl.replace(/^ws/, 'http');
  return async (day, language) => {
    const query = new URLSearchParams({ day, language }).toString();
    const response = await send(`${base}/daily-dilemmas/classic?${query}`);
    if (!response.ok) throw new Error(`/daily-dilemmas/classic answered ${response.status}`);
    return DailyClassicDilemmaResponseDto.parse(await response.json()).dilemma;
  };
}
