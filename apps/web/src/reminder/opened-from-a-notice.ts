import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { HOME_PATH } from '../home-path.ts';
import { useRoomApi } from '../room/room-api-context.tsx';

/** What the address of a notice of the daily reminder says it came from: `/app?from=daily-reminder`. */
const FROM_A_NOTICE = 'daily-reminder';

/**
 * The player opened a notice of the daily reminder: the room server learns it, so the notices keep
 * coming, and the address loses the mark, so going back or reloading does not count it again.
 */
export function useOpenedFromANotice(): void {
  const api = useRoomApi();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fromANotice = params.get('from') === FROM_A_NOTICE;

  useEffect(() => {
    if (!fromANotice) return;
    // Nothing to tell the player if it fails: the notices only stop after a week without opening one.
    api.dailyReminderOpened().catch(() => undefined);
    void navigate(HOME_PATH, { replace: true });
  }, [api, fromANotice, navigate]);
}
