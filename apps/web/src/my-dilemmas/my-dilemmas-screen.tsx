import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useAccount } from '../account/account-context.tsx';
import { SIGN_IN_PATH } from '../account/account-paths.ts';
import { signInFrom } from '../account/sign-in-screen.tsx';
import { Icon } from '../components/icon.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import { HOME_PATH } from '../home-path.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';
import { DilemmaEditor } from './dilemma-editor.tsx';
import {
  MY_DILEMMAS_PATH,
  myDilemmaPath,
  type MyDilemmaSummary,
  NEW_DILEMMA_PATH,
  needsChanges,
} from './my-dilemmas.ts';
import styles from './my-dilemmas.module.css';

/** What the list knows of the player's dilemmas: nothing yet, them, or that it could not ask. */
export type MyDilemmasLoad =
  | { readonly status: 'loading' }
  | { readonly status: 'loaded'; readonly dilemmas: readonly MyDilemmaSummary[] }
  | { readonly status: 'failed' };

/** The player's dilemmas, asked once they have an account; `reload` asks again. */
export function useMyDilemmas(signedIn: boolean): MyDilemmasLoad & { readonly reload: () => void } {
  const api = useRoomApi();
  const [load, setLoad] = useState<MyDilemmasLoad>({ status: 'loading' });
  const [asked, setAsked] = useState(0);
  const reload = useCallback(() => setAsked((count) => count + 1), []);

  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    api.myDilemmas().then(
      (dilemmas) => current && setLoad({ status: 'loaded', dilemmas }),
      () => current && setLoad({ status: 'failed' }),
    );
    return () => {
      current = false;
    };
  }, [api, signedIn, asked]);

  return { ...load, reload };
}

/**
 * /my-dilemmas: the dilemmas the player created, those that need them first (rejected, then in
 * review), and the way to create another. Without an account, the way to sign in, where they are kept.
 */
export function MyDilemmasScreen() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { email } = useAccount();
  const signedIn = email !== undefined;
  const load = useMyDilemmas(signedIn);
  const someone = t('pickDilemmas.someone');

  return (
    <div className={screen.screen}>
      <header className={styles.header}>
        <Link className={styles.back} to={HOME_PATH} aria-label={t('myDilemmas.back')}>
          <Icon name="arrowBack" />
        </Link>
        <h1 className={styles.title}>{t('myDilemmas.title')}</h1>
      </header>
      {!signedIn ? (
        <main className={styles.empty}>
          <span aria-hidden="true" className={styles.emptyIcon}>
            <Icon name="accountCircle" size={32} />
          </span>
          <p className={styles.emptyTitle}>{t('pickDilemmas.signInTitle')}</p>
          <p className={styles.caption}>{t('myDilemmas.signInText')}</p>
          <Link className={styles.primary} to={SIGN_IN_PATH} state={signInFrom(pathname)}>
            {t('account.signIn')}
          </Link>
        </main>
      ) : load.status === 'failed' ? (
        <main className={styles.empty}>
          <p role="alert" className={styles.emptyTitle}>
            {t('myDilemmas.loadFailed')}
          </p>
          <button type="button" className={styles.secondary} onClick={load.reload}>
            {t('myDilemmas.retry')}
          </button>
        </main>
      ) : load.status === 'loading' ? (
        <main className={styles.main} aria-busy="true" />
      ) : load.dilemmas.length === 0 ? (
        <main className={styles.empty}>
          <span aria-hidden="true" className={styles.emptyIcon}>
            <Icon name="editNote" size={32} />
          </span>
          <p className={styles.emptyTitle}>{t('myDilemmas.emptyTitle')}</p>
          <p className={styles.caption}>{t('myDilemmas.emptyText')}</p>
        </main>
      ) : (
        <main className={styles.main}>
          <ul className={styles.rows}>
            {inOrder(load.dilemmas).map((dilemma) => (
              <li key={dilemma.dilemmaId}>
                <Link
                  className={styles.row}
                  to={myDilemmaPath(dilemma.dilemmaId)}
                  data-attention={dilemma.status !== 'private' || undefined}
                >
                  <span className={styles.rowText}>
                    {dilemma.status !== 'private' && (
                      <span className={styles.badge}>
                        <Icon name={STATUS_ICONS[dilemma.status]} size={14} />
                        {t(`myDilemmas.status.${dilemma.status}`)}
                      </span>
                    )}
                    {dilemma.status === 'private' && dilemma.changesInReview && (
                      <span className={styles.badge}>
                        <Icon name="hourglass" size={14} />
                        {t('myDilemmas.status.changesInReview')}
                      </span>
                    )}
                    <span className={styles.rowTitle}>
                      <DilemmaText text={dilemma.text} personInTheGap={someone} />
                    </span>
                    <span className={styles.caption}>{metaOf(dilemma, t)}</span>
                    {dilemma.status === 'rejected' && (
                      <span className={styles.caption}>{t('myDilemmas.rejectedText')}</span>
                    )}
                    {dilemma.status === 'in-review' && (
                      <span className={styles.caption}>{t('myDilemmas.inReviewText')}</span>
                    )}
                  </span>
                  <Icon name="chevronRight" size={22} />
                </Link>
              </li>
            ))}
          </ul>
        </main>
      )}
      {signedIn && load.status === 'loaded' && (
        <footer className={styles.footer}>
          <Link className={styles.primary} to={NEW_DILEMMA_PATH}>
            <Icon name="add" size={20} />
            {t('myDilemmas.create')}
          </Link>
        </footer>
      )}
    </div>
  );
}

/** The mark of each status but that of a private dilemma that plays. */
const STATUS_ICONS = {
  rejected: 'block',
  'in-review': 'hourglass',
  'hidden-by-reports': 'visibilityOff',
  withdrawn: 'visibilityOff',
  private: 'lock',
} as const;

/** Those that need the player first: rejected, then in review, then the rest as they came. */
function inOrder(dilemmas: readonly MyDilemmaSummary[]): MyDilemmaSummary[] {
  const rank = (dilemma: MyDilemmaSummary) =>
    needsChanges(dilemma) ? 0 : dilemma.status === 'in-review' ? 1 : 2;
  return [...dilemmas].sort((one, other) => rank(one) - rank(other));
}

type Translate = (key: string, options?: Readonly<Record<string, unknown>>) => string;

/** «Honestidad · Desde 16 · Comprometido». */
export function metaOf(
  dilemma: Pick<MyDilemmaSummary, 'category' | 'minimumAge' | 'compromising'>,
  t: Translate | ReturnType<typeof useTranslation>['t'],
): string {
  const say = t as Translate;
  return [
    say(`categories.${dilemma.category}`),
    dilemma.minimumAge === 18 ? say('myDilemmas.adultsOnly') : say('myDilemmas.from16'),
    ...(dilemma.compromising ? [say('myDilemmas.compromising')] : []),
  ].join(' · ');
}

/** /my-dilemmas/new: the form of a new dilemma; once saved, its page. */
export function NewDilemmaScreen() {
  const navigate = useNavigate();
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <DilemmaEditor
        onBack={() => void navigate(MY_DILEMMAS_PATH)}
        onSaved={({ dilemmaId }) => void navigate(myDilemmaPath(dilemmaId), { replace: true })}
      />
    </div>
  );
}

/** /my-dilemmas/:dilemmaId/edit: the form of one of the player's dilemmas; once saved, its page. */
export function EditDilemmaScreen() {
  const navigate = useNavigate();
  const { dilemmaId = '' } = useParams();
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <DilemmaEditor
        editing={dilemmaId}
        onBack={() => void navigate(myDilemmaPath(dilemmaId))}
        onSaved={() => void navigate(myDilemmaPath(dilemmaId), { replace: true })}
      />
    </div>
  );
}
