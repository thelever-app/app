import { GAP_MARKER } from '@thelever-app/protocol';
import type { PlayState } from '../game/play-state.ts';
import { useId, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import type { GroupScreen as GroupScreenContent } from './titles.ts';
import styles from './results.module.css';

const SIGNS: Readonly<Record<GroupScreenContent['which'], IconName>> = {
  divided: 'callSplit',
  united: 'handshake',
};

/**
 * A screen of the group of an anonymous room, with nobody named: the dilemma that divided it the
 * most, or the one it agreed on the most, with how many chose each option, as its reveal showed.
 * The gap is written as «alguien del grupo».
 */
export function GroupScreen({
  game,
  screen,
  position,
  total,
}: {
  readonly game: PlayState;
  readonly screen: GroupScreenContent;
  /** Where the screen is among the screens of the group, from 0. */
  readonly position: number;
  readonly total: number;
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const dilemma = game.dilemmas.find(({ dilemmaId }) => dilemmaId === screen.dilemma.dilemmaId);
  if (!dilemma) return null;
  const plain = (text: string) => text.replaceAll(GAP_MARKER, t('pickDilemmas.someone'));
  const counts = screen.dilemma.distribution;
  const votes = counts.reduce((sum, { count }) => sum + count, 0);
  const pair = counts.length === 2;

  return (
    <section className={styles.groupScreen} aria-labelledby={titleId} data-group={screen.which}>
      <p className={styles.titleCount}>
        {t('results.group.count', { position: position + 1, total })}
      </p>
      <h1 id={titleId} className={styles.titleName}>
        <Icon name={SIGNS[screen.which]} size={18} />
        {t(`results.group.${screen.which}`)}
      </h1>
      <p className={styles.groupQuestion}>{plain(dilemma.text)}</p>
      <ul className={styles.groupOptions}>
        {counts.map(({ optionId, count }, index) => {
          const percent = `${votes === 0 ? 0 : Math.round((count / votes) * 100)}%`;
          const color = pair
            ? `var(--color-option-${'ab'[index]})`
            : `var(--color-option-${index + 1})`;
          const text = dilemma.options.find((option) => option.optionId === optionId)?.text ?? '';
          return (
            <li key={optionId} className={styles.groupOption}>
              <span className={styles.groupOptionHead}>
                <span className={styles.groupOptionText}>{plain(text)}</span>
                <span className={styles.groupOptionCount}>
                  {t('reveal.optionCount', { count, percent })}
                </span>
              </span>
              <span aria-hidden="true" className={styles.groupTrack}>
                <span
                  className={styles.groupBar}
                  style={{ '--share': percent, '--option': color } as CSSProperties}
                />
              </span>
            </li>
          );
        })}
      </ul>
      <p className={styles.groupNote}>{t(`results.group.${screen.which}Note`)}</p>
    </section>
  );
}
