import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import styles from '../results/results-strip.module.css';

/** Where the member is while reviewing the result of a sent game: a reveal, the results, or the end. */
export type ReviewPlace =
  | { readonly kind: 'reveal'; readonly position: number }
  | { readonly kind: 'results' }
  | { readonly kind: 'end' };

interface ReviewStripProps {
  readonly dilemmaCount: number;
  /** The reveal on show, which the strip marks and keeps in sight. */
  readonly current: number;
  readonly onGo: (place: ReviewPlace) => void;
}

/**
 * Every reveal of a sent game, then its titles and ranking and its end, the reveal on show marked:
 * from any reveal, the member goes straight to another, or back to the results.
 */
export function ReviewStrip({ dilemmaCount, current, onGo }: ReviewStripProps) {
  const { t } = useTranslation();
  const currentRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
    // Going to another reveal draws the strip again: the focus stays on the reveal chosen.
    if (document.activeElement === document.body) {
      currentRef.current?.focus({ preventScroll: true });
    }
  }, [current]);

  // Each reveal is told by its number: only the results and the end carry a symbol.
  const places: readonly { place: ReviewPlace; icon?: IconName; text: string }[] = [
    ...Array.from({ length: dilemmaCount }, (_, position) => ({
      place: { kind: 'reveal', position } as const,
      text: t('sentGame.review.dilemma', { position: position + 1 }),
    })),
    { place: { kind: 'results' }, icon: 'leaderboard', text: t('sentGame.review.results') },
    { place: { kind: 'end' }, icon: 'sportsScore', text: t('sentGame.review.end') },
  ];

  return (
    <nav aria-label={t('sentGame.review.label')} className={styles.strip}>
      <ul className={styles.list}>
        {places.map(({ place, icon, text }) => {
          const isCurrent = place.kind === 'reveal' && place.position === current;
          return (
            <li key={text}>
              <button
                type="button"
                ref={isCurrent ? currentRef : undefined}
                className={styles.chip}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => onGo(place)}
              >
                {icon && <Icon name={icon} size={18} />}
                {text}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
