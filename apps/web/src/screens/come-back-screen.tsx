import type { RequestToComeBackResponseDto } from '@thelever-app/protocol';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
// Inline, in the page itself, as the other screens of a room that says no.
import doubtingAtTrackEnd from '../assets/brand/doubting-at-track-end.svg?inline';
import { Icon } from '../components/icon.tsx';
import type { JoinedLateState } from '../game/late-join-notice.tsx';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { isJoinRefusal, JoinRefusal, type JoinRefusalCode } from './join-refusal.tsx';
import screen from './screen.module.css';
import styles from './join-refusal.module.css';
import { useGoHome } from '../navigation/app-history.ts';

/** How often the screen asks how the request goes, which keeps it alive for the room. */
export const CHECK_EVERY_MS = 2000;

/**
 * Whoever was expelled from the room asks its host to let them back in, and waits: once let in,
 * into the room; told no, the screen of who was expelled; with the room gone, its refusal. It asks
 * how it goes only once the room has the request, and asks again if the room lost it while they
 * still wait. Leaving the screen stops asking.
 */
export function ComeBackScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const goHome = useGoHome();
  const api = useRoomApi();
  const { roomId = '' } = useParams();
  const [refusal, setRefusal] = useState<JoinRefusalCode | null>(null);
  // Once answered, leaving the screen has nothing to stop.
  const waiting = useRef(true);

  useEffect(() => {
    let current = true;
    let next: ReturnType<typeof setTimeout> | undefined;
    const ask = () => void api.requestToComeBack(roomId).then(follow, failed);
    const checkLater = () => {
      next = setTimeout(
        () => void api.checkRequestToComeBack(roomId).then(follow, failed),
        CHECK_EVERY_MS,
      );
    };
    const stop = (refused: JoinRefusalCode) => {
      waiting.current = false;
      setRefusal(refused);
    };
    function follow({ status, joinedLate }: RequestToComeBackResponseDto) {
      if (!current) return;
      if (status === 'waiting') {
        checkLater();
      } else if (status === 'none') {
        // The room no longer has the request, but the player still waits on this screen.
        ask();
      } else if (status === 'refused') {
        stop('player-expelled');
      } else {
        waiting.current = false;
        const state: JoinedLateState | null = joinedLate ? { joinedLate: true } : null;
        void navigate(`/rooms/${roomId}`, { replace: true, state });
      }
    }
    function failed(error: unknown) {
      if (!current) return;
      const code = error instanceof RoomApiError ? error.code : undefined;
      // Told no before, never expelled, or a room that will not take them: the room says which.
      if (code === 'not-expelled') follow({ status: 'let-in', joinedLate: false });
      else if (isJoinRefusal(code)) stop(code);
      else {
        // Anything else may pass: the screen asks again in a while.
        console.error(error);
        checkLater();
      }
    }
    ask();
    return () => {
      current = false;
      clearTimeout(next);
      if (waiting.current) void api.cancelRequestToComeBack(roomId).catch(() => {});
    };
  }, [api, navigate, roomId]);

  const cancel = () => goHome();
  if (refusal) return <JoinRefusal code={refusal} onAction={cancel} />;
  return (
    <div className={screen.screen}>
      <div className={styles.body}>
        <button type="button" className={styles.back} aria-label={t('home.back')} onClick={cancel}>
          <Icon name="arrowBack" />
        </button>
        <div className={styles.message}>
          <div className={styles.illustration}>
            <img
              src={doubtingAtTrackEnd}
              alt={t('joinRefusal.illustration')}
              width={360}
              height={170}
            />
          </div>
          <h1 className={styles.title}>{t('comeBack.title')}</h1>
          <p className={styles.text}>{t('comeBack.text')}</p>
          <p role="status" className={styles.waiting}>
            <Icon name="hourglass" size={20} />
            {t('comeBack.waiting')}
          </p>
        </div>
        <button type="button" className={styles.secondary} onClick={cancel}>
          {t('comeBack.cancel')}
        </button>
      </div>
    </div>
  );
}
