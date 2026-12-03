import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import styles from './ranking-wait.module.css';

/** The ranking waits for everyone to reach it: who has not yet, and that the titles stay open. */
export function RankingWait({ missing }: { readonly missing: readonly string[] }) {
  const { t } = useTranslation();
  const missingId = useId();
  return (
    <div className={styles.wait}>
      <span className={styles.icon}>
        <Icon name="hourglass" size={28} />
      </span>
      <h1 className={styles.title}>{t('results.wait.title')}</h1>
      <p className={styles.text}>{t('results.wait.text')}</p>
      {missing.length > 0 && (
        <>
          <span id={missingId} className={styles.label}>
            {t('results.wait.missing')}
          </span>
          <ul aria-labelledby={missingId} className={styles.missing}>
            {missing.map((name) => (
              <li key={name} className={styles.name}>
                {name}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
