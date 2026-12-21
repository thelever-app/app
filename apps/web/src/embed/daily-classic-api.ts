import { DailyClassicDilemmaResponseDto } from '@thelever-app/protocol';
import type { DailyClassic } from './daily-widget.tsx';

/**
 * The classic daily dilemma of a day in a language, from the file the public web publishes for it
 * on the domain of the widget: without a player, a token or anything kept on the device. It fails
 * when there is no file for that day, which the widget shows as a day without a dilemma.
 */
export function httpDailyClassic(
  send: typeof fetch = fetch,
): (day: string, language: string) => Promise<DailyClassic | null> {
  return async (day, language) => {
    const path = `/_site/daily/classic/${encodeURIComponent(day)}/${encodeURIComponent(language)}.json`;
    const response = await send(path);
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return DailyClassicDilemmaResponseDto.parse(await response.json()).dilemma;
  };
}
