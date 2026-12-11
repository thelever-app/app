import type { AvatarDto } from '@thelever-app/protocol';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon, type IconName } from './icon.tsx';
import styles from './ranking-row.module.css';

/** How many badges a row shows; the rest are counted as «+N». */
const VISIBLE_BADGES = 2;

/** A badge of a row: a title won, with its symbol and its name. */
export interface RankingBadge {
  readonly key: string;
  readonly icon: IconName;
  readonly label: string;
}

interface RankingRowProps {
  /** The position, shared on a tie: «1.º». */
  readonly position: number;
  readonly avatar: AvatarDto;
  /** The name as the screen writes it: «Luis (tú)». */
  readonly name: string;
  /** None in the history, which keeps the positions but not the points. */
  readonly points?: number | undefined;
  /** The row of whoever looks at it, on the surface. */
  readonly self?: boolean;
  readonly badges?: readonly RankingBadge[];
}

/** A ranking: the rows in order, named by a heading. */
export function RankingRows({
  labelledBy,
  children,
}: {
  /** The id of the heading that names the list. */
  readonly labelledBy: string;
  readonly children: ReactNode;
}) {
  return (
    <ol className={styles.list} aria-labelledby={labelledBy}>
      {children}
    </ol>
  );
}

/**
 * A player in a ranking, on one line: position, face, name, the badges of the titles won right after
 * it and «N puntos» at the end. A long name ends in an ellipsis; past two badges, the rest are «+N».
 */
export function RankingRow({
  position,
  avatar,
  name,
  points,
  self = false,
  badges = [],
}: RankingRowProps) {
  const { t, i18n } = useTranslation();
  const shown = badges.slice(0, VISIBLE_BADGES);
  const rest = badges.slice(VISIBLE_BADGES);
  return (
    <li className={styles.row} data-self={self ? '' : undefined}>
      <span className={styles.position}>{t('ranking.position', { position })}</span>
      <Avatar avatar={avatar} size="s" />
      <span className={styles.who}>
        <span className={styles.name}>{name}</span>
        {badges.length > 0 && (
          <span className={styles.badges}>
            {shown.map((badge) => (
              <span key={badge.key} className={styles.badge} role="img" aria-label={badge.label}>
                <Icon name={badge.icon} size={16} />
              </span>
            ))}
            {rest.length > 0 && (
              <span className={styles.badge}>
                <span aria-hidden="true">+{rest.length}</span>
                {rest.map((badge) => (
                  <span
                    key={badge.key}
                    className={styles.more}
                    role="img"
                    aria-label={badge.label}
                  />
                ))}
              </span>
            )}
          </span>
        )}
      </span>
      {points !== undefined && (
        <span className={styles.points}>
          {new Intl.NumberFormat(i18n.language).format(points)}{' '}
          <span className={styles.unit}>{t('ranking.pointsUnit', { count: points })}</span>
        </span>
      )}
    </li>
  );
}
