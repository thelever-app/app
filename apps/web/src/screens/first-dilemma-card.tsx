import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import type { FirstDilemma, LeftOut } from './create-room-form.tsx';
import styles from './first-dilemma-card.module.css';

interface FirstDilemmaCardProps {
  readonly dilemma: FirstDilemma;
  /** Why the room starts without it, if it does: for adults in Classic, or compromising with filters. */
  readonly leftOut: LeftOut | undefined;
}

/** The dilemma the room starts with, as the link opened it; off when the ambience leaves it out. */
export function FirstDilemmaCard({ dilemma, leftOut }: FirstDilemmaCardProps) {
  const { t } = useTranslation();
  const off = leftOut !== undefined;
  const category = t(`categories.${dilemma.category}`);
  return (
    <section
      className={styles.first}
      aria-label={t('pickDilemmas.title', { number: 1 })}
      aria-disabled={off || undefined}
      data-off={off || undefined}
      data-testid="first-dilemma"
    >
      <Icon name={off ? 'block' : 'pushPin'} size={22} />
      <span className={styles.firstText}>
        <span className={styles.kicker}>
          {off ? t('playDilemma.leftOut') : t('playDilemma.firstDilemma')}
        </span>
        <span className={styles.name}>
          {dilemma.name ?? (
            <DilemmaText text={dilemma.text} personInTheGap={t('pickDilemmas.someone')} />
          )}
        </span>
        <span className={styles.about} data-testid="first-dilemma-about">
          {leftOut === 'in-classic'
            ? t('playDilemma.offInClassic')
            : leftOut === 'with-filters'
              ? t('playDilemma.offWithFilters')
              : dilemma.minimumAge === 18
                ? t('playDilemma.aboutForAdults', { category })
                : t('playDilemma.about', { category })}
        </span>
      </span>
    </section>
  );
}
