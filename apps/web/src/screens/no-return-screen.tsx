import type { ErrorCodeDto } from '@thelever-app/protocol';
import { useTranslation } from 'react-i18next';
// Inline, in the page itself: these screens show when the network may be gone.
import mascotWaving from '../assets/brand/mascot-waving.svg?inline';
import doubtingAtTrackEnd from '../assets/brand/doubting-at-track-end.svg?inline';
import { Icon } from '../components/icon.tsx';
import screen from './screen.module.css';
import styles from './join-refusal.module.css';

interface NoReturnScreenProps {
  /** Why the room will not take the player back, as the server said it. */
  readonly code: ErrorCodeDto | undefined;
  readonly onReload: () => void;
  /** Back to the start, to create a room or join another. */
  readonly onHome: () => void;
}

type Variant = 'gone' | 'device' | 'update' | 'identity' | 'expelled';

/** Any other reason gets the variant that lets the player try again, which may help. */
function variantOf(code: ErrorCodeDto | undefined): Variant {
  switch (code) {
    case 'game-not-found':
    case 'room-not-found':
      return 'gone';
    case 'player-not-in-game':
    case 'player-not-in-room':
      return 'device';
    case 'player-expelled':
      return 'expelled';
    case 'unsupported-contract-version':
      return 'update';
    default:
      return 'identity';
  }
}

/**
 * The room will not take the player back: what happened, and the way on. Back to the start always,
 * and reloading instead when it may help.
 */
export function NoReturnScreen({ code, onReload, onHome }: NoReturnScreenProps) {
  const { t } = useTranslation();
  const variant = variantOf(code);
  const reloads = variant === 'update' || variant === 'identity';

  return (
    <div className={screen.screen}>
      <div className={styles.body}>
        <button type="button" className={styles.back} aria-label={t('home.back')} onClick={onHome}>
          <Icon name="arrowBack" />
        </button>
        <div className={styles.message}>
          {variant === 'update' ? (
            <span className={styles.mascot}>
              <img src={mascotWaving} alt="" width={112} height={112} />
            </span>
          ) : (
            <div className={styles.illustration}>
              <img
                src={doubtingAtTrackEnd}
                alt={t('joinRefusal.illustration')}
                width={360}
                height={170}
              />
            </div>
          )}
          <h1 className={styles.title}>{t(`noReturn.${variant}.title`)}</h1>
          <p className={styles.text}>{t(`noReturn.${variant}.text`)}</p>
        </div>
        <button type="button" className={styles.action} onClick={reloads ? onReload : onHome}>
          {reloads && <Icon name="refresh" size={20} />}
          {t(`noReturn.${variant}.action`)}
        </button>
      </div>
    </div>
  );
}
