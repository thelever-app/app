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
    <div className={screen.screen}>
      <header className={styles.header}>
        <Link className={styles.back} to={MY_DILEMMAS_PATH} aria-label={t('myDilemmas.back')}>
          <Icon name="arrowBack" />
        </Link>
        <h1 className={styles.title}>{t('myDilemmas.manage.title')}</h1>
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
      {shown === undefined && <main className={styles.main} aria-busy="true" />}
      {dilemma && (
        <main className={styles.main}>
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
          <article className={styles.card}>
            <h2 className={styles.question}>
              <DilemmaText text={dilemma.text} personInTheGap={someone} />
            </h2>
            <ol
              className={styles.options}
              data-layout={dilemma.options.length === 2 ? 'pair' : 'list'}
              aria-label={t('myDilemmas.manage.options')}
            >
              {dilemma.options.map((option, index) => (
                <li
                  key={option.id}
                  className={styles.option}
                  style={{ '--swatch': optionColor(index, dilemma.options.length) } as object}
                >
                  <DilemmaText text={option.text} personInTheGap={someone} />
                </li>
              ))}
            </ol>
            <p className={styles.caption}>
              {[
                metaOf(dilemma, t),
                capitalized(languageName(dilemma.language, i18n.language)),
              ].join(' · ')}
            </p>
          </article>
          {dilemma.visibility === 'private' ? (
            <>
              <p className={styles.status}>
                <Icon name="lock" size={20} />
                {t('myDilemmas.manage.onlyYou')}
              </p>
              <Statistics dilemma={dilemma} />
            </>
          ) : (
            <PublicStatistics dilemma={dilemma} />
          )}
          <div className={styles.actions}>
            <Link className={styles.row} to={editDilemmaPath(dilemmaId)}>
              <Icon name="edit" size={22} />
              <span className={styles.rowText}>
                <span className={styles.rowTitle}>{t('myDilemmas.manage.edit')}</span>
                <span className={styles.caption}>{t('myDilemmas.manage.editHint')}</span>
              </span>
              <Icon name="chevronRight" size={22} />
            </Link>
            <button type="button" className={styles.action} onClick={() => setDeleting(true)}>
              <Icon name="delete" size={22} />
              <span className={styles.rowTitle}>{t('myDilemmas.manage.delete')}</span>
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
 * How it has played: the games, the answers and the reactions it got, every version together; the
 * vote split of the version that plays, once enough people answered it.
 */
function Statistics({ dilemma }: { readonly dilemma: MyDilemmaResponseDto }) {
  const { t, i18n } = useTranslation();
  const { games, answers, topReactions, voteSplit } = dilemma.statistics;
  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent' });
  const someone = t('pickDilemmas.someone');
  return (
    <section className={styles.section} aria-labelledby="dilemma-statistics">
      <h2 id="dilemma-statistics" className={styles.signage}>
        {t('myDilemmas.manage.statistics')}
      </h2>
      <ul className={styles.stats}>
        <li className={styles.stat}>{t('myDilemmas.manage.games', { count: games })}</li>
        <li className={styles.stat}>{t('myDilemmas.manage.answers', { count: answers })}</li>
        {topReactions.length > 0 && (
          <li className={styles.stat}>
            {t('myDilemmas.manage.reactions')}{' '}
            {topReactions.map(({ reaction }) => reaction).join(' ')}
          </li>
        )}
      </ul>
      {voteSplit ? (
        <>
          <h3 className={styles.signage}>{t('myDilemmas.manage.split')}</h3>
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
                    <strong>{percent.format(share / 100)}</strong>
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
        </>
      ) : (
        <p className={styles.caption}>
          {t('myDilemmas.manage.splitHidden', { minimum: MINIMUM_ANSWERS_FOR_THE_SPLIT })}
        </p>
      )}
    </section>
  );
}

/** The icon of where a public dilemma stands. */
const PUBLIC_ICONS = {
  'in-catalog': 'verified',
  'in-exploration': 'explore',
} as const;

/**
 * Of a public dilemma, how it is doing in each of its languages, the one of the device first if
 * it has it: games, answers, likes and reactions.
 */
function PublicStatistics({ dilemma }: { readonly dilemma: MyDilemmaResponseDto }) {
  const { t, i18n } = useTranslation();
  const languages = dilemma.statistics.byLanguage;
  const [chosen, setChosen] = useState<string>();
  const shown =
    languages.find(({ language }) => language === (chosen ?? dilemma.language)) ?? languages[0];
  return (
    <>
      {(dilemma.status === 'in-catalog' || dilemma.status === 'in-exploration') && (
        <p className={styles.status}>
          <Icon name={PUBLIC_ICONS[dilemma.status]} size={20} />
          {t(`myDilemmas.manage.${dilemma.status}`)}
        </p>
      )}
      {shown && (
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
            languages.length > 1
              ? undefined
              : capitalized(languageName(shown.language, i18n.language))
          }
        />
      )}
    </>
  );
}
