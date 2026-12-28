import type { RoomPreviewResponseDto } from '@thelever-app/protocol';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Avatar } from '../avatar/avatar.tsx';
import { AmbienceSummary } from '../components/ambience-summary.tsx';
import { BrandMark } from '../components/brand-mark.tsx';
import { Icon } from '../components/icon.tsx';
import { VariantBadges } from '../components/variant-badges.tsx';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { isJoinRefusal, JoinRefusal, type JoinRefusalCode } from './join-refusal.tsx';
import { JoinRoomForm } from './join-room-form.tsx';
import { useAccessGate } from './use-access-gate.tsx';
import screen from './screen.module.css';
import styles from './join-screen.module.css';
import { useGoHome } from '../navigation/app-history.ts';

/**
 * How the player came: by the code they typed, which they go back to, and, from the lobby of a room
 * of their own, that room, which they leave for this one.
 */
export interface JoinState {
  readonly fromCode?: boolean;
  readonly leavingRoomId?: string;
}

type Preview =
  | { readonly status: 'loading' }
  | { readonly status: 'found'; readonly room: RoomPreviewResponseDto }
  | { readonly status: 'refused'; readonly code: JoinRefusalCode }
  | { readonly status: 'failed' };

/** How many of those inside the card of the room draws; the count says how many there are. */
const VISIBLE_PLAYERS = 5;

/**
 * /join/:code, where the link, the QR and the code field lead: whose room it is, what kind and who
 * is inside before entering, and the avatar and the nickname to enter with. A room that turns the player away, before or
 * on joining, leaves the screen to the reason why.
 */
export function JoinScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const goHome = useGoHome();
  const { code = '' } = useParams();
  const api = useRoomApi();
  // The answer keeps the code it answers: while it answers another one, the screen is loading.
  const [answer, setAnswer] = useState<{ readonly code: string; readonly preview: Preview }>();

  // Whoever typed the code goes back to it, as they left it; whoever came by the link or the QR,
  // to the start. A room that does not exist sends everyone to type another code.
  const state = useLocation().state as JoinState | null;
  const fromCode = state?.fromCode === true;
  const back = () => void (fromCode ? navigate(-1) : goHome());
  // Whoever came by a link without the access code writes it before seeing the room.
  const { withAccess, accessCodeScreen } = useAccessGate(back);

  useEffect(() => {
    let current = true;
    withAccess(() => api.previewRoom(code)).then(
      (room) => {
        // Without a room, the player went back from the access code, and leaves the screen.
        if (current && room) setAnswer({ code, preview: { status: 'found', room } });
      },
      (error: unknown) => {
        if (!current) return;
        const refusal = error instanceof RoomApiError ? error.code : undefined;
        setAnswer({
          code,
          preview: isJoinRefusal(refusal)
            ? { status: 'refused', code: refusal }
            : { status: 'failed' },
        });
      },
    );
    return () => {
      current = false;
    };
  }, [api, code, withAccess]);
  const preview: Preview = answer?.code === code ? answer.preview : { status: 'loading' };

  const tryAnotherCode = () => void (fromCode ? navigate(-1) : navigate('/join'));
  const home = () => goHome();
  if (preview.status === 'refused') {
    const action = preview.code === 'room-code-not-found' ? tryAnotherCode : home;
    return <JoinRefusal code={preview.code} onAction={action} />;
  }

  return (
    <div className={screen.screen}>
      <div className={styles.body}>
        <div className={styles.top}>
          <button type="button" className={styles.back} aria-label={t('home.back')} onClick={back}>
            <Icon name="arrowBack" />
          </button>
          <BrandMark onSelect={home} />
        </div>
        {preview.status === 'loading' && <p>{t('joinRoom.loading')}</p>}
        {preview.status === 'failed' && <p role="alert">{t('roomErrors.unknown')}</p>}
        {preview.status === 'found' && (
          <>
            <section
              className={styles.preview}
              aria-label={t('joinRoom.roomOf', { host: preview.room.hostNickname, code })}
            >
              <span className={styles.signage} data-testid="room-of">
                {t('joinRoom.roomOf', { host: preview.room.hostNickname, code })}
              </span>
              <div className={styles.inside}>
                <ul className={styles.avatars} data-testid="room-avatars">
                  {preview.room.players
                    .slice(0, VISIBLE_PLAYERS)
                    .map(({ avatar, nickname }, index) => (
                      <li key={index}>
                        <Avatar avatar={avatar} size="xs" name={nickname} />
                      </li>
                    ))}
                </ul>
                <span className={styles.count} data-testid="player-count">
                  {t('joinRoom.inTheRoom', { count: preview.room.players.length })}
                </span>
              </div>
              <AmbienceSummary
                ambience={preview.room.ambience}
                testId="room-ambience"
                badges={<VariantBadges variant={preview.room.variant} />}
                aside={t('lobby.ambience')}
              />
              <p className={styles.line} data-testid="room-variant">
                <Icon
                  name={preview.room.variant === 'nominal' ? 'visibility' : 'visibilityOff'}
                  size={20}
                />
                <span>
                  <strong>{t(`variant.${preview.room.variant}.name`)}</strong>{' '}
                  {t(`variant.${preview.room.variant}.text`)}
                </span>
              </p>
              {preview.room.adultsOnly && (
                <p className={styles.line} data-testid="room-adults-only">
                  <Icon name="adultsOnly" size={20} />
                  <span>
                    <strong>{t('lobby.adults.name')}</strong> {t('lobby.adults.text')}
                  </span>
                </p>
              )}
              {preview.room.compromisingDilemmas && (
                <p className={styles.line} data-testid="room-compromising">
                  <Icon name="heartBroken" size={20} />
                  <span>
                    <strong>{t('lobby.compromising.name')}</strong> {t('lobby.compromising.text')}
                  </span>
                </p>
              )}
            </section>
            <JoinRoomForm
              roomId={preview.room.roomId}
              players={preview.room.players}
              suggestedAvatar={preview.room.suggestedAvatar}
              leavingRoomId={state?.leavingRoomId}
              onRefused={(refusal) =>
                setAnswer({ code, preview: { status: 'refused', code: refusal } })
              }
            />
          </>
        )}
      </div>
      {accessCodeScreen}
    </div>
  );
}
