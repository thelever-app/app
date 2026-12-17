import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from '../components/icon.tsx';
import rows from '../screens/home-rows.module.css';
import { MY_DILEMMAS_PATH, needsChanges } from './my-dilemmas.ts';
import { useMyDilemmas } from './my-dilemmas-screen.tsx';

/**
 * «Mis dilemas», at the end of «Con tu grupo» for a player with an account: how many they created,
 * and how many need changes, standing out while any does.
 */
export function MyDilemmasRow() {
  const { t } = useTranslation();
  const load = useMyDilemmas(true);
  const dilemmas = load.status === 'loaded' ? load.dilemmas : [];
  const rejected = dilemmas.filter(needsChanges).length;
  const line =
    load.status !== 'loaded'
      ? undefined
      : dilemmas.length === 0
        ? t('home.myDilemmasNone')
        : [
            t('home.myDilemmasCount', { count: dilemmas.length }),
            ...(rejected > 0 ? [t('home.myDilemmasRejected', { count: rejected })] : []),
          ].join(' · ');

  return (
    <Link to={MY_DILEMMAS_PATH} className={rows.row} data-asks={rejected > 0}>
      <span aria-hidden="true" className={rows.picture}>
        <Icon name="editNote" size={22} />
      </span>
      <span className={rows.text}>
        <span className={rows.title}>{t('home.myDilemmas')}</span>
        {line !== undefined && <span className={rows.line}>{line}</span>}
      </span>
      <Icon name="chevronRight" size={22} />
    </Link>
  );
}
