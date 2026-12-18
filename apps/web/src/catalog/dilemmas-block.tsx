import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useAccount } from '../account/account-context.tsx';
import { SIGN_IN_PATH } from '../account/account-paths.ts';
import { signInFrom } from '../account/sign-in-screen.tsx';
import { Icon, type IconName } from '../components/icon.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import { MY_DILEMMAS_PATH, NEW_DILEMMA_PATH, needsChanges } from '../my-dilemmas/my-dilemmas.ts';
import { useMyDilemmas } from '../my-dilemmas/my-dilemmas-screen.tsx';
import { useRoomApi } from '../room/room-api-context.tsx';
import home from '../screens/home-screen.module.css';
import { CATALOG_PATH } from './catalog-paths.ts';
import styles from './dilemmas-block.module.css';

/** How many dilemmas the catalog has in the language of the device, and of how many categories. */
function useCatalogSize(): { readonly total: number; readonly categories: number } | undefined {
  const { i18n } = useTranslation();
  const api = useRoomApi();
  const language = deviceLanguage(i18n);
  const [size, setSize] = useState<{ readonly total: number; readonly categories: number }>();
  useEffect(() => {
    let current = true;
    api.exploreCatalog({ language, order: 'best' }).then(
      ({ total, categories }) => current && setSize({ total, categories }),
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [api, language]);
  return size;
}

/**
 * «Dilemas», after the daily dilemma: exploring the catalog, the player's own dilemmas once they
 * have any, standing out while one needs them, and creating one, which needs an account.
 */
export function DilemmasBlock() {
  const { t } = useTranslation();
  const titleId = useId();
  const { pathname } = useLocation();
  const { email } = useAccount();
  const signedIn = email !== undefined;
  const size = useCatalogSize();
  const mine = useMyDilemmas(signedIn);
  const dilemmas = signedIn && mine.status === 'loaded' ? mine.dilemmas : [];
  const needsYou = dilemmas.some(needsChanges);

  return (
    <section aria-labelledby={titleId} className={home.block}>
      <h2 id={titleId} className={home.blockTitle}>
        {t('home.dilemmas')}
      </h2>
      <div className={styles.card}>
        <BlockRow
          to={CATALOG_PATH}
          icon="explore"
          title={t('home.exploreDilemmas')}
          line={
            size &&
            t('home.catalogSize', {
              dilemmas: t('home.dilemmaCount', { count: size.total }),
              count: size.categories,
            })
          }
        />
        {dilemmas.length > 0 && (
          <BlockRow
            to={MY_DILEMMAS_PATH}
            icon="editNote"
            title={t('home.myDilemmas')}
            line={t('home.dilemmaCount', { count: dilemmas.length })}
            alert={needsYou ? t('home.needsYou') : undefined}
          />
        )}
        {signedIn ? (
          <BlockRow
            to={NEW_DILEMMA_PATH}
            icon="add"
            title={t('home.createDilemma')}
            line={t('home.createDilemmaHint')}
          />
        ) : (
          <BlockRow
            to={SIGN_IN_PATH}
            state={signInFrom(pathname)}
            icon="add"
            title={t('home.createDilemma')}
            line={t('home.createDilemmaNeedsAccount')}
          />
        )}
      </div>
    </section>
  );
}

interface BlockRowProps {
  readonly to: string;
  readonly state?: unknown;
  readonly icon: IconName;
  readonly title: string;
  readonly line: string | undefined;
  /** What it asks of the player, as a mark beside it. */
  readonly alert?: string | undefined;
}

function BlockRow({ to, state, icon, title, line, alert }: BlockRowProps) {
  return (
    <Link to={to} state={state} className={styles.row}>
      <span aria-hidden="true" className={styles.picture}>
        <Icon name={icon} size={22} />
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {line !== undefined && <span className={styles.line}>{line}</span>}
      </span>
      {alert && (
        <span role="img" aria-label={alert} className={styles.alert}>
          <Icon name="priorityHigh" size={16} />
        </span>
      )}
      <Icon name="chevronRight" size={22} />
    </Link>
  );
}
