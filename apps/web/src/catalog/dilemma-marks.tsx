import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import styles from '../lobby/pick-round-dilemma-sheet.module.css';

interface DilemmaMarksProps {
  readonly forAdults: boolean;
  readonly compromising?: boolean;
  /** Created by the player who looks at it. */
  readonly own?: boolean;
}

/** The marks of a dilemma below its text: «+18», «Comprometido» and «Tuyo», those it has. */
export function DilemmaMarks({ forAdults, compromising = false, own = false }: DilemmaMarksProps) {
  const { t } = useTranslation();
  if (!forAdults && !compromising && !own) return null;
  return (
    <span className={styles.marks}>
      {forAdults && (
        <span className={styles.mark}>
          <Icon name="adultsOnly" size={14} />
          {t('pickDilemmas.adultsOnly')}
        </span>
      )}
      {compromising && (
        <span className={styles.mark}>
          <Icon name="heartBroken" size={14} />
          {t('pickDilemmas.compromising')}
        </span>
      )}
      {own && (
        <span className={styles.mark}>
          <Icon name="person" size={14} />
          {t('catalog.own')}
        </span>
      )}
    </span>
  );
}
