import type { MyDilemmaResponseDto } from '@thelever-app/protocol';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';
import { Icon } from '../components/icon.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';
import { optionColor } from './dilemma-editor.tsx';
import {
  capitalized,
  editDilemmaPath,
  languageName,
  MY_DILEMMAS_PATH,
  myDilemmaRoomPath,
} from './my-dilemmas.ts';
import { ambienceToSend } from '../catalog/ambience-to-send.ts';
import { HowItIsDoing } from '../catalog/how-it-is-doing.tsx';
import catalog from '../catalog/catalog.module.css';
import type { SendDilemma } from '../sent-game/send-screen.tsx';
import { SEND_PATH } from '../sent-game/sent-game-paths.ts';
import { ManageDilemmaLoading } from './my-dilemmas-loading.tsx';
import { metaOf } from './my-dilemmas-screen.tsx';
import { ReasonsSheet } from './reasons-sheet.tsx';
import styles from './my-dilemmas.module.css';

/** The answers a dilemma needs before its vote split shows, so nobody can tell who voted what. */
export const MINIMUM_ANSWERS_FOR_THE_SPLIT = 20;

type Load =
  | { readonly id: string; readonly status: 'loaded'; readonly dilemma: MyDilemmaResponseDto }
  | { readonly id: string; readonly status: 'failed' };

/** Whether the dilemma can be played: a private one that plays, or a public one in the catalog. */
export function playable(dilemma: Pick<MyDilemmaResponseDto, 'visibility' | 'status'>): boolean {
  return dilemma.visibility === 'private'
    ? dilemma.status === 'private'
    : dilemma.status === 'in-catalog' || dilemma.status === 'in-exploration';
}

/**
 * /my-dilemmas/:dilemmaId, «Tu dilema»: the dilemma as it plays, where it stands, its statistics,
 * or, of a public one, how it is doing in each language, the ways to edit it, discard the changes
 * in review or delete it, and, while it can be played, to play it live or send it to the group.
 */
export function ManageDilemmaScreen() {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const navigate = useNavigate();
  const { dilemmaId = '' } = useParams();
  const language = deviceLanguage(i18n);
  const [load, setLoad] = useState<Load | undefined>(undefined);
  const [asked, setAsked] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [reasonsOpen, setReasonsOpen] = useState(false);
  /** Why the last thing asked did not work: a game plays it, or anything else. */
  const [failed, setFailed] = useState<'in-play' | 'other' | null>(null);
  const someone = t('pickDilemmas.someone');

  useEffect(() => {
    let current = true;
    api.myDilemma(dilemmaId, language).then(
      (dilemma) => current && setLoad({ id: dilemmaId, status: 'loaded', dilemma }),
      () => current && setLoad({ id: dilemmaId, status: 'failed' }),
    );
    return () => {
      current = false;
    };
  }, [api, dilemmaId, language, asked]);

  const discard = () => {
    setFailed(null);
    api.discardMyDilemmaChanges(dilemmaId).then(
      () => setAsked((count) => count + 1),
      () => setFailed('other'),
    );
  };

  const remove = () => {
    setFailed(null);
    api.deleteMyDilemma(dilemmaId).then(
      () => void navigate(MY_DILEMMAS_PATH, { replace: true }),
      (error: unknown) => {
        setDeleting(false);
        setFailed(
          error instanceof RoomApiError && error.code === 'dilemma-in-play' ? 'in-play' : 'other',
        );
      },
    );
  };

  const shown = load?.id === dilemmaId ? load : undefined;
  const dilemma = shown?.status === 'loaded' ? shown.dilemma : undefined;
  const standing = dilemma?.visibility === 'public' ? publicStanding(dilemma.status) : undefined;

  const send = () => {
    if (!dilemma) return;
    const state: SendDilemma = {
      ambience: ambienceToSend(dilemma),
      dilemma: {
        dilemmaId: dilemma.dilemmaId,
        text: dilemma.text,
        from: 'my-dilemmas',
        language: dilemma.language,
      },
    };
    void navigate(SEND_PATH, { state });
  };

  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <header className={styles.header}>
        <Link className={styles.back} to={MY_DILEMMAS_PATH} aria-label={t('myDilemmas.back')}>
          <Icon name="arrowBack" />
        </Link>
        <h1 className={styles.manageTitle}>{t('myDilemmas.manage.title')}</h1>
      </header>
      {shown?.status === 'failed' && (
        <main className={styles.empty}>
          <p role="alert" className={styles.emptyTitle}>
            {t('myDilemmas.editor.loadFailed')}
          </p>
          <button
            type="button"
            className={styles.secondary}
            onClick={() => setAsked((count) => count + 1)}
          >
            {t('myDilemmas.retry')}
          </button>
        </main>
      )}
      {shown === undefined && (
        <main className={styles.manageMain} aria-busy="true">
          <ManageDilemmaLoading />
        </main>
      )}
      {dilemma && (
        <main className={styles.manageMain}>
          {dilemma.changesInReview && (
            <div role="status" className={styles.status}>
              <Icon name="hourglass" size={20} />
              <span className={styles.statusText}>
                <span>
                  <strong>{t('myDilemmas.manage.changesInReviewTitle')}</strong>{' '}
                  {t('myDilemmas.manage.changesInReviewText')}
                </span>
                <button type="button" className={styles.link} onClick={discard}>
                  {t('myDilemmas.manage.discard')}
                </button>
              </span>
            </div>
          )}
          {dilemma.status === 'in-review' && (
            <p role="status" className={styles.status}>
              <Icon name="hourglass" size={20} />
              {t('myDilemmas.inReviewText')}
            </p>
          )}
          {dilemma.status === 'rejected' && (
            <div role="status" className={styles.status} data-tone="alert">
              <Icon name="block" size={20} />
              <span className={styles.statusText}>
                <span>{t('myDilemmas.manage.rejected')}</span>
                {dilemma.rejection && (
                  <button
                    type="button"
                    className={styles.link}
                    onClick={() => setReasonsOpen(true)}
                  >
                    {t('myDilemmas.editor.reasonsLink')}
                  </button>
                )}
              </span>
            </div>
          )}
          {dilemma.status === 'hidden-by-reports' && (
            <p role="status" className={styles.status}>
              <Icon name="visibilityOff" size={20} />
              {t('myDilemmas.status.hidden-by-reports')}
            </p>
          )}
          {dilemma.status === 'withdrawn' && (
            <div role="status" className={styles.status}>
              <Icon name="visibilityOff" size={20} />
              <span className={styles.statusText}>
                <span>{t('myDilemmas.status.withdrawn')}</span>
                {dilemma.rejection && (
                  <button
                    type="button"
                    className={styles.link}
                    onClick={() => setReasonsOpen(true)}
                  >
                    {t('myDilemmas.editor.reasonsLink')}
                  </button>
                )}
              </span>
            </div>
          )}
          {failed && (
            <p role="alert" className={styles.status} data-tone="alert">
              <Icon name="info" size={20} />
              {failed === 'in-play' ? t('myDilemmas.manage.inPlay') : t('myDilemmas.manage.failed')}
            </p>
          )}
          <article className={styles.dilemmaCard}>
            {standing && (
              <span className={styles.badge}>
                <Icon name={PUBLIC_ICONS[standing]} size={14} />
                {t(`myDilemmas.status.${standing}`)}
              </span>
            )}
            <h2 className={styles.dilemmaText}>
              <DilemmaText text={dilemma.text} personInTheGap={someone} />
            </h2>
            {dilemma.visibility === 'private' && (
              <ol className={styles.optionList} aria-label={t('myDilemmas.manage.options')}>
                {dilemma.options.map((option) => (
                  <li key={option.id} className={styles.optionItem}>
                    <DilemmaText text={option.text} personInTheGap={someone} />
                  </li>
                ))}
              </ol>
            )}
            {standing && <p className={styles.cardNote}>{t(`myDilemmas.manage.${standing}`)}</p>}
            <p className={styles.cardNote}>
              {[
                metaOf(dilemma, t),
                capitalized(languageName(dilemma.language, i18n.language)),
              ].join(' · ')}
            </p>
            {dilemma.visibility === 'private' && (
              <p className={styles.cardHint}>{t('myDilemmas.manage.onlyYou')}</p>
            )}
          </article>
          {dilemma.visibility === 'private' ? (
            <Statistics dilemma={dilemma} />
          ) : (
            <PublicStatistics dilemma={dilemma} />
          )}
          <div className={styles.actionList}>
            <Link className={styles.actionRow} to={editDilemmaPath(dilemmaId)}>
              <Icon name="edit" size={22} />
              <span className={styles.actionText}>
                <span className={styles.actionTitle}>{t('myDilemmas.manage.edit')}</span>
                <span className={styles.actionHint}>{t('myDilemmas.manage.editHint')}</span>
              </span>
              <Icon name="chevronRight" size={20} />
            </Link>
            <button type="button" className={styles.actionRow} onClick={() => setDeleting(true)}>
              <Icon name="delete" size={22} />
              <span className={styles.actionText}>
                <span className={styles.actionTitle} data-strong>
                  {t('myDilemmas.manage.delete')}
                </span>
              </span>
              <Icon name="chevronRight" size={20} />
            </button>
          </div>
        </main>
      )}
      {dilemma && playable(dilemma) && (
        <footer className={catalog.footer}>
          <Link className={catalog.primary} to={myDilemmaRoomPath(dilemmaId)}>
            <Icon name="playArrow" size={22} />
            {t('catalog.playLive')}
          </Link>
          <button type="button" className={catalog.secondary} onClick={send}>
            <Icon name="send" size={20} />
            {t('catalog.send')}
          </button>
        </footer>
      )}
      {reasonsOpen && dilemma?.rejection && (
        <ReasonsSheet
          decidedBy="team"
          withdrawn={dilemma.status === 'withdrawn'}
          reasons={[{ facts: dilemma.rejection.facts, section: dilemma.rejection.rule }]}
          onClose={() => setReasonsOpen(false)}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t('myDilemmas.manage.deleteTitle')}
        text={t('myDilemmas.manage.deleteText')}
        confirm={t('myDilemmas.manage.deleteConfirm')}
        onConfirm={remove}
        cancel={t('myDilemmas.manage.deleteCancel')}
      />
    </div>
  );
}

/**
 * How it has played: the games and the answers, the reactions it got, every version together; the
 * vote split of the version that plays, once enough people answered it.
 */
function Statistics({ dilemma }: { readonly dilemma: MyDilemmaResponseDto }) {
  const { t } = useTranslation();
  const { games, answers, topReactions } = dilemma.statistics;
  return (
    <HowItIsDoing
      title={t('myDilemmas.manage.statistics')}
      games={games}
      answers={answers}
      topReactions={topReactions}
    >
      <VoteSplit dilemma={dilemma} />
    </HowItIsDoing>
  );
}

/** How its votes split, every language together, or why it does not show yet. */
function VoteSplit({ dilemma }: { readonly dilemma: MyDilemmaResponseDto }) {
  const { t, i18n } = useTranslation();
  const { voteSplit } = dilemma.statistics;
  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent' });
  const someone = t('pickDilemmas.someone');
  if (!voteSplit) {
    return (
      <p className={styles.splitHidden}>
        {t('myDilemmas.manage.splitHidden', { minimum: MINIMUM_ANSWERS_FOR_THE_SPLIT })}
      </p>
    );
  }
  return (
    <div className={styles.splitBlock}>
      <h3 className={styles.splitTitle}>{t('myDilemmas.manage.split')}</h3>
      <ul className={styles.split}>
        {dilemma.options.map((option, index) => {
          const share = voteSplit.percentages[index] ?? 0;
          const color = optionColor(index, dilemma.options.length);
          return (
            <li key={option.id} className={styles.splitRow}>
              <span className={styles.splitHead}>
                <span>
                  <DilemmaText text={option.text} personInTheGap={someone} />
                </span>
                <span className={styles.splitShare}>{percent.format(share / 100)}</span>
              </span>
              <span aria-hidden="true" className={styles.bar}>
                <span
                  className={styles.barFill}
                  style={{ width: `${share}%`, '--swatch': color } as object}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The icon of where a public dilemma stands. */
const PUBLIC_ICONS = {
  'in-catalog': 'verified',
  'in-exploration': 'explore',
} as const;

type PublicStanding = keyof typeof PUBLIC_ICONS;

/** Where a public dilemma stands in the catalog, if it is in it. */
function publicStanding(status: MyDilemmaResponseDto['status']): PublicStanding | undefined {
  return status === 'in-catalog' || status === 'in-exploration' ? status : undefined;
}

/**
 * Of a public dilemma, how it is doing in each of its languages, the one of the device first if
 * it has it: games, answers, likes and reactions; and how its votes split, every language together.
 */
function PublicStatistics({ dilemma }: { readonly dilemma: MyDilemmaResponseDto }) {
  const { t, i18n } = useTranslation();
  const languages = dilemma.statistics.byLanguage;
  const [chosen, setChosen] = useState<string>();
  const shown =
    languages.find(({ language }) => language === (chosen ?? dilemma.language)) ?? languages[0];
  if (!shown) return null;
  return (
    <HowItIsDoing
      games={shown.games}
      answers={shown.answers}
      likes={shown.likes}
      topReactions={shown.topReactions}
      aside={
        languages.length > 1 && (
          <select
            className={styles.languageSelect}
            aria-label={t('myDilemmas.manage.language')}
            value={shown.language}
            onChange={(event) => setChosen(event.target.value)}
          >
            {languages.map(({ language }) => (
              <option key={language} value={language}>
                {capitalized(languageName(language, i18n.language))}
              </option>
            ))}
          </select>
        )
      }
      note={
        languages.length > 1 ? undefined : capitalized(languageName(shown.language, i18n.language))
      }
    >
      <VoteSplit dilemma={dilemma} />
    </HowItIsDoing>
  );
}
