import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import { TITLE_ICONS, type ResultsScreen } from './titles.ts';
import styles from './results-strip.module.css';

interface ResultsStripProps {
  readonly screens: readonly ResultsScreen[];
  /** The screen on show, which the strip marks and keeps in sight. */
  readonly current: number;
  readonly onGo: (index: number) => void;
  /** The ranking still waits for someone. */
  readonly rankingWaits?: boolean;
}

/**
 * Every screen of the results, the one on show marked: from any of them, the player goes straight
 * to another, a title from the ranking or the ranking from a title.
 */
export function ResultsStrip({ screens, current, onGo, rankingWaits = false }: ResultsStripProps) {
  const { t } = useTranslation();
  const currentRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
    // Going to another screen draws the strip again: the focus stays on the screen chosen.
    if (document.activeElement === document.body) {
      currentRef.current?.focus({ preventScroll: true });
    }
  }, [current]);

  const shown = (screen: ResultsScreen): { readonly icon: IconName; readonly text: string } => {
    switch (screen.kind) {
      case 'title':
        return {
          icon: TITLE_ICONS[screen.title.title],
          text: t(`results.titles.${screen.title.title}`),
        };
      case 'group':
        return {
          icon: screen.screen.which === 'divided' ? 'callSplit' : 'groups',
          text: t(`results.strip.${screen.screen.which}`),
        };
      case 'knows':
        return { icon: 'personSearch', text: t('results.strip.knows') };
      case 'ranking':
        return {
          icon: rankingWaits ? 'hourglass' : 'leaderboard',
          text: t('results.strip.ranking'),
        };
    }
  };

  return (
    <nav aria-label={t('results.strip.label')} className={styles.strip}>
      <ul className={styles.list}>
        {screens.map((screen, index) => {
          const { icon, text } = shown(screen);
          const isCurrent = index === current;
          return (
            <li key={`${screen.kind}-${index}`}>
              <button
                type="button"
                ref={isCurrent ? currentRef : undefined}
                className={styles.chip}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={
                  screen.kind === 'ranking' && rankingWaits
                    ? t('results.strip.rankingWaits')
                    : undefined
                }
                onClick={() => onGo(index)}
              >
                <Icon name={icon} size={18} />
                {text}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
