import type { RequestToComeBackResponseDto } from '@thelever-app/protocol';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
// Inline, in the page itself, as the other screens of a room that says no.
import doubtingAtTrackEnd from '../assets/brand/doubting-at-track-end.svg?inline';
import { Icon } from '../components/icon.tsx';
import type { JoinedLateState } from '../game/late-join-notice.tsx';
import { HOME_PATH } from '../home-path.ts';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { JoinRefusal } from './join-refusal.tsx';
import screen from './screen.module.css';
import styles from './join-refusal.module.css';

/** How often the screen asks how the request goes, which keeps it alive for the room. */
export const CHECK_EVERY_MS = 2000;

/**
 * Whoever was expelled from the room asks its host to let them back in, and waits: once let in,
 * into the room; told no, the screen of who was expelled. Leaving the screen stops asking.
 */
export function ComeBackScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const api = useRoomApi();
  const { roomId = '' } = useParams();
  const [refused, setRefused] = useState(false);
  // Once answered, leaving the screen has nothing to stop.
  const waiting = useRef(true);

  useEffect(() => {
    let current = true;
    const follow = ({ status, joinedLate }: RequestToComeBackResponseDto) => {
      if (!current || status === 'waiting') return;
      waiting.current = false;
      if (status === 'refused') {
        setRefused(true);
      } else if (status === 'let-in') {
        const state: JoinedLateState | null = joinedLate ? { joinedLate: true } : null;
        void navigate(`/rooms/${roomId}`, { replace: true, state });
      } else {
        void navigate(HOME_PATH, { replace: true });
      }
    };
    const failed = (error: unknown) => {
      if (!current) return;
      const code = error instanceof RoomApiError ? error.code : undefined;
      // Told no before, or never expelled: the room says which.
      if (code === 'player-expelled') follow({ status: 'refused', joinedLate: false });
      else if (code === 'not-expelled') follow({ status: 'let-in', joinedLate: false });
      else console.error(error);
    };
    api.requestToComeBack(roomId).then(follow, failed);
    const timer = setInterval(() => {
      if (waiting.current) api.checkRequestToComeBack(roomId).then(follow, failed);
    }, CHECK_EVERY_MS);
    return () => {
      current = false;
      clearInterval(timer);
      if (waiting.current) void api.cancelRequestToComeBack(roomId).catch(() => {});
    };
  }, [api, navigate, roomId]);

  const cancel = () => void navigate(HOME_PATH);
  if (refused) return <JoinRefusal code="player-expelled" onAction={cancel} />;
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
