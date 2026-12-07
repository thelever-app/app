import type { AmbienceOrCustomDto } from '@thelever-app/protocol';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AMBIENCE_ICONS } from '../lobby/ambiences.ts';
import { Icon } from './icon.tsx';
import styles from './ambience-summary.module.css';

interface AmbienceSummaryProps {
  readonly ambience: AmbienceOrCustomDto;
  /** Its badges, below the name: `VariantBadges`, `AdultsBadge`. */
  readonly badges?: ReactNode;
  /** On the right of the name: a text is drawn as a sign («AMBIENTE»), anything else as it is. */
  readonly aside?: ReactNode;
  /** The test id of the whole block, whose text has the name and the badges. */
  readonly testId?: string;
}

/**
 * The ambience of a room, a game or a league: its symbol and its name, never cut, its badges, and an
 * aside.
 */
export function AmbienceSummary({ ambience, badges, aside, testId }: AmbienceSummaryProps) {
  const { t } = useTranslation();
  return (
    <div className={styles.summary} data-testid={testId}>
      <div className={styles.top}>
        <span className={styles.name}>
          <Icon name={AMBIENCE_ICONS[ambience]} size={22} />
          <span className={styles.nameText}>{t(`ambience.${ambience}.name`)}</span>
        </span>
        {aside !== undefined && (
          <span className={styles.aside}>
            {typeof aside === 'string' ? <span className={styles.label}>{aside}</span> : aside}
          </span>
        )}
      </div>
      {badges !== undefined && <div className={styles.badges}>{badges}</div>}
    </div>
  );
}
