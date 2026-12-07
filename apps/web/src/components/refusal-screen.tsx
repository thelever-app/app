import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
// Inline, in the page itself: these screens show when the network may be gone.
import doubtingAtTrackEnd from '../assets/brand/doubting-at-track-end.svg?inline';
import screen from '../screens/screen.module.css';
import { ScreenHeader } from './screen-header.tsx';
import styles from './refusal-screen.module.css';

/** A button of the screen: what it says and what it does. */
export interface RefusalAction {
  readonly label: string;
  readonly onClick: () => void;
}

interface RefusalScreenProps {
  /** The way back, at the top. */
  readonly onBack: () => void;
  readonly backLabel: string;
  readonly title: string;
  readonly text: string;
  /** In place of La Palanca at the end of the track. */
  readonly illustration?: ReactNode;
  /** What follows the text, as what the player is waiting for. */
  readonly children?: ReactNode;
  /** The way on, at the bottom. */
  readonly action?: RefusalAction | undefined;
  /** Another way on, below it. */
  readonly secondaryAction?: RefusalAction | undefined;
  /** What happened at the top of the screen, not in its middle: where there is no way on. */
  readonly atTop?: boolean;
}

/** La Palanca at the end of the track, by a closed level crossing, from edge to edge of the screen. */
export function TrackEndIllustration() {
  const { t } = useTranslation();
  return (
    <div className={styles.illustration}>
      <img src={doubtingAtTrackEnd} alt={t('joinRefusal.illustration')} width={360} height={170} />
    </div>
  );
}

/** The player cannot go where they tried: what happened, and the way on. */
export function RefusalScreen({
  onBack,
  backLabel,
  title,
  text,
  illustration,
  children,
  action,
  secondaryAction,
  atTop = false,
}: RefusalScreenProps) {
  return (
    <div className={screen.screen}>
      <ScreenHeader back={onBack} backLabel={backLabel} />
      <div className={styles.body}>
        <div className={styles.message} role="alert" data-at-top={atTop || undefined}>
          {illustration ?? <TrackEndIllustration />}
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.text}>{text}</p>
          {children}
        </div>
        {(action || secondaryAction) && (
          <div className={styles.actions}>
            {action && (
              <button type="button" className={styles.primary} onClick={action.onClick}>
                {action.label}
              </button>
            )}
            {secondaryAction && (
              <button type="button" className={styles.secondary} onClick={secondaryAction.onClick}>
                {secondaryAction.label}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
