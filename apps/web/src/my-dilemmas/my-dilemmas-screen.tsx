import { GAP_MARKER } from '@thelever-app/protocol';
import { useCallback, useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useAccount } from '../account/account-context.tsx';
import { SIGN_IN_PATH } from '../account/account-paths.ts';
import { signInFrom } from '../account/sign-in-screen.tsx';
import { Icon, type IconName } from '../components/icon.tsx';
import catalog from '../catalog/catalog.module.css';
import { CATEGORIES, type Category } from '../lobby/categories.ts';
import { DilemmaText } from '../game/dilemma-text.tsx';
import { HOME_PATH } from '../home-path.ts';
import { deviceLanguage } from '../i18n/i18n.ts';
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
import { MyDilemmasLoading } from './my-dilemmas-loading.tsx';
import styles from './my-dilemmas.module.css';

/** What the list knows of the player's dilemmas: nothing yet, them, or that it could not ask. */
export type MyDilemmasLoad =
  | { readonly status: 'loading' }
  | { readonly status: 'loaded'; readonly dilemmas: readonly MyDilemmaSummary[] }
  | { readonly status: 'failed' };

/** The player's dilemmas, asked once they have an account; `reload` asks again. */
export function useMyDilemmas(signedIn: boolean): MyDilemmasLoad & { readonly reload: () => void } {
  const { i18n } = useTranslation();
  const language = deviceLanguage(i18n);
  const api = useRoomApi();
  const [load, setLoad] = useState<MyDilemmasLoad>({ status: 'loading' });
  const [asked, setAsked] = useState(0);
  const reload = useCallback(() => setAsked((count) => count + 1), []);

  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    api.myDilemmas(language).then(
      ({ dilemmas }) => current && setLoad({ status: 'loaded', dilemmas }),
      () => current && setLoad({ status: 'failed' }),
    );
    return () => {
      current = false;
    };
  }, [api, language, signedIn, asked]);

  return { ...load, reload };
}

/** «Privados» or «Públicos»: the dilemmas only the player plays, or those of the catalog. */
type Tab = MyDilemmaSummary['visibility'];

const TABS: readonly Tab[] = ['private', 'public'];

/** Whether the dilemma is of that category and has what the player typed in its text or tags. */
function matches(
  dilemma: MyDilemmaSummary,
  category: Category | undefined,
  text: string,
  someone: string,
): boolean {
  const typed = text.trim().replace(/^#/, '').toLocaleLowerCase();
  if (category && dilemma.category !== category) return false;
  if (!typed) return true;
  const written = dilemma.text.replaceAll(GAP_MARKER, someone).toLocaleLowerCase();
  return (
    written.includes(typed) || dilemma.tags.some((tag) => tag.toLocaleLowerCase().includes(typed))
  );
}

/**
 * /my-dilemmas: the dilemmas the player created, the private ones and the public ones on two tabs,
 * each marked while one of its dilemmas needs them; searched by text and tags and filtered by
 * category, those that need them first, and the way to create another. Without an account, the
 * way to sign in, where they are kept.
 */
export function MyDilemmasScreen() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { email } = useAccount();
  const tabsId = useId();
  const signedIn = email !== undefined;
  const load = useMyDilemmas(signedIn);
  const someone = t('pickDilemmas.someone');
  const [tab, setTab] = useState<Tab>('private');
  const [category, setCategory] = useState<Category | undefined>(undefined);
  const [text, setText] = useState('');
  const all = load.status === 'loaded' ? load.dilemmas : [];
  const shown = inOrder(
    all.filter(
      (dilemma) => dilemma.visibility === tab && matches(dilemma, category, text, someone),
    ),
  );
  const listed = load.status === 'loaded' && all.length > 0;

  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <header className={listed ? catalog.top : styles.header}>
        <div className={catalog.titleRow}>
          <Link className={styles.back} to={HOME_PATH} aria-label={t('myDilemmas.back')}>
            <Icon name="arrowBack" />
          </Link>
          <h1 className={styles.title}>{t('myDilemmas.title')}</h1>
        </div>
        {listed && (
          <>
            <div className={styles.tabs} role="tablist" aria-label={t('myDilemmas.tabs')}>
              {TABS.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="tab"
                  id={`${tabsId}-${option}`}
                  aria-selected={tab === option}
                  aria-controls={`${tabsId}-panel`}
                  className={styles.tab}
                  onClick={() => setTab(option)}
                >
                  {t(`myDilemmas.tab.${option}`)}
                  {all.some(
                    (dilemma) => dilemma.visibility === option && needsChanges(dilemma),
                  ) && (
                    <span role="img" aria-label={t('home.needsYou')} className={styles.tabAlert}>
                      <Icon name="priorityHigh" size={13} />
                    </span>
                  )}
                </button>
              ))}
            </div>
            <label className={catalog.searchField}>
              <Icon name="search" size={22} />
              <input
                type="search"
                className={catalog.searchInput}
                aria-label={t('catalog.search')}
                placeholder={t('catalog.searchPlaceholder')}
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </label>
            <div className={catalog.chips} role="group" aria-label={t('pickDilemmas.categories')}>
              {[undefined, ...CATEGORIES].map((id) => (
                <button
                  key={id ?? 'all'}
                  type="button"
                  aria-pressed={category === id}
                  className={catalog.chip}
                  onClick={() => setCategory(id)}
                >
                  {id ? t(`categories.${id}`) : t('pickDilemmas.all')}
                </button>
              ))}
            </div>
          </>
        )}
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
        <main className={styles.listMain} aria-busy="true">
          <MyDilemmasLoading />
        </main>
      ) : all.length === 0 ? (
        <main className={styles.empty}>
          <span aria-hidden="true" className={styles.emptyIcon}>
            <Icon name="editNote" size={32} />
          </span>
          <p className={styles.emptyTitle}>{t('myDilemmas.emptyTitle')}</p>
          <p className={styles.caption}>{t('myDilemmas.emptyText')}</p>
        </main>
      ) : (
        <main
          className={styles.listMain}
          id={`${tabsId}-panel`}
          role="tabpanel"
          aria-labelledby={`${tabsId}-${tab}`}
        >
          <p className={styles.caption}>{t(`myDilemmas.hint.${tab}`)}</p>
          {shown.length === 0 && <p className={styles.noMatch}>{t('myDilemmas.noMatch')}</p>}
          <ul className={styles.rows}>
            {shown.map((dilemma) => (
              <li key={dilemma.dilemmaId}>
                <Link
                  className={styles.row}
                  to={myDilemmaPath(dilemma.dilemmaId)}
                  data-attention={needsChanges(dilemma) || undefined}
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
                    <span className={styles.caption}>
                      {dilemma.exploration
                        ? [
                            t(`categories.${dilemma.category}`),
                            t('myDilemmas.explored', dilemma.exploration),
                          ].join(' · ')
                        : dilemma.figures
                          ? [
                              t(`categories.${dilemma.category}`),
                              t('myDilemmas.manage.games', { count: dilemma.figures.games }),
                              t('myDilemmas.likes', { count: dilemma.figures.likes }),
                            ].join(' · ')
                          : metaOf(dilemma, t)}
                    </span>
                    {isExplained(dilemma.status) && (
                      <span className={styles.caption}>{t(STATUS_TEXTS[dilemma.status])}</span>
                    )}
                  </span>
                  <span className={styles.chevron}>
                    <Icon name="chevronRight" size={22} />
                  </span>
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
  'publication-rejected': 'block',
  'in-review': 'hourglass',
  'publication-in-review': 'hourglass',
  'hidden-by-reports': 'visibilityOff',
  withdrawn: 'visibilityOff',
  private: 'lock',
  'in-catalog': 'verified',
  'in-exploration': 'explore',
  'out-of-exploration': 'info',
} as const satisfies Record<MyDilemmaSummary['status'], IconName>;

/** What the list says below a dilemma of each status that has something for the player to know. */
const STATUS_TEXTS = {
  rejected: 'myDilemmas.rejectedText',
  'publication-rejected': 'myDilemmas.publicationRejectedText',
  'in-review': 'myDilemmas.inReviewText',
  'publication-in-review': 'myDilemmas.publicationInReviewText',
  'out-of-exploration': 'myDilemmas.outOfExplorationText',
} as const satisfies Partial<Record<MyDilemmaSummary['status'], string>>;

function isExplained(status: MyDilemmaSummary['status']): status is keyof typeof STATUS_TEXTS {
  return status in STATUS_TEXTS;
}

/** Those that need the player first, then those in review, then the rest as they came. */
function inOrder(dilemmas: readonly MyDilemmaSummary[]): MyDilemmaSummary[] {
  const rank = (dilemma: MyDilemmaSummary) =>
    needsChanges(dilemma)
      ? 0
      : dilemma.status === 'in-review' || dilemma.status === 'publication-in-review'
        ? 1
        : 2;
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
