import {
  EXPLORATION_PLAYERS,
  type MyDilemmaResponseDto,
  type PublishDilemmaResponseDto,
} from '@thelever-app/protocol';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';
import { Icon, type IconName } from '../components/icon.tsx';
import { useUnderEighteen } from '../first-access/device-age.tsx';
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
  translationsPath,
} from './my-dilemmas.ts';
import { CreatorBlocked, useCreatorBlock } from './creator-blocked.tsx';
import { PublishingForAdultsSheet, PublishResult, PublishSheet } from './publish-dilemma.tsx';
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
/** The new answers it takes for the vote split to change, for the same reason. */
const ANSWERS_PER_SPLIT_CHANGE = 20;

type Load =
  | { readonly id: string; readonly status: 'loaded'; readonly dilemma: MyDilemmaResponseDto }
  | { readonly id: string; readonly status: 'failed' };

/** The private dilemmas that play: publishing one does not stop its creator from playing it. */
const PLAYABLE_PRIVATE: readonly MyDilemmaResponseDto['status'][] = [
  'private',
  'publication-in-review',
  'publication-rejected',
  'out-of-exploration',
];

/** Whether the dilemma can be played: a private one that plays, or a public one in the catalog. */
export function playable(dilemma: Pick<MyDilemmaResponseDto, 'visibility' | 'status'>): boolean {
  return dilemma.visibility === 'private'
    ? PLAYABLE_PRIVATE.includes(dilemma.status)
    : dilemma.status === 'in-catalog' || dilemma.status === 'in-exploration';
}

/**
 * /my-dilemmas/:dilemmaId, «Tu dilema»: the dilemma as it plays, where it stands, its statistics,
 * or, of a public one, how it is doing in each language, the ways to edit it, review its
 * translations, publish it or make it private again, take back what waits for the team or delete
 * it, and, while it can be played, to play it live or send it to the group.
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
  const [publishing, setPublishing] = useState(false);
  /** What came of publishing it, until the player goes back to the dilemma. */
  const [published, setPublished] = useState<PublishDilemmaResponseDto | undefined>(undefined);
  const { block, ask: askWhyBlocked } = useCreatorBlock({ atOnce: false });
  /** Why the last thing asked did not work: a game plays it, or anything else. */
  const [failed, setFailed] = useState<'in-play' | 'other' | null>(null);
  const underEighteen = useUnderEighteen();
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

  /** Does it, and shows the dilemma as it stands then. */
  const change = (doing: Promise<void>) => {
    setFailed(null);
    doing.then(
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

  const reviewed =
    dilemma?.translations.filter(({ translation }) => translation === 'reviewed').length ?? 0;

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

  if (block || published) {
    return (
      <div className={`${screen.screen} ${screen.fixed}`}>
        {block && <CreatorBlocked block={block} />}
        {!block && published && (
          <PublishResult
            dilemmaId={dilemmaId}
            answer={published}
            onSee={() => {
              setPublished(undefined);
              setAsked((count) => count + 1);
            }}
          />
        )}
      </div>
    );
  }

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
                <button
                  type="button"
                  className={styles.link}
                  onClick={() => change(api.discardMyDilemmaChanges(dilemmaId))}
                >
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
          {dilemma.status === 'publication-in-review' && (
            <div role="status" className={styles.status}>
              <Icon name="hourglass" size={20} />
              <span className={styles.statusText}>
                <span>
                  <strong>{t('myDilemmas.manage.publicationInReviewTitle')}</strong>{' '}
                  {t('myDilemmas.manage.publicationInReviewText')}
                </span>
                <button
                  type="button"
                  className={styles.link}
                  onClick={() => change(api.cancelMyPublication(dilemmaId))}
                >
                  {t('myDilemmas.manage.cancelPublication')}
                </button>
              </span>
            </div>
          )}
          {dilemma.status === 'publication-rejected' && (
            <div role="status" className={styles.status}>
              <Icon name="block" size={20} />
              <span className={styles.statusText}>
                <span>
                  <strong>{t('myDilemmas.manage.notPublishedTitle')}</strong>{' '}
                  {t('myDilemmas.manage.notPublishedText')}
                </span>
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
          {dilemma.status === 'out-of-exploration' && (
            <p role="status" className={styles.status}>
              <Icon name="info" size={20} />
              <span>
                <strong>{t('myDilemmas.manage.notLikedTitle')}</strong>{' '}
                {t('myDilemmas.manage.notLikedText', { players: EXPLORATION_PLAYERS })}
              </span>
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
            {/* No edit brings back one the curation team withdrew. */}
            {dilemma.status !== 'withdrawn' && (
              <Link className={styles.actionRow} to={editDilemmaPath(dilemmaId)}>
                <ActionContent
                  icon="edit"
                  title={t('myDilemmas.manage.edit')}
                  hint={t(editHintOf(dilemma))}
                />
              </Link>
            )}
            {dilemma.visibility === 'private' && dilemma.translations.length > 0 && (
              <Link className={styles.actionRow} to={translationsPath(dilemmaId)}>
                <ActionContent
                  icon="translate"
                  title={t('myDilemmas.manage.translations')}
                  hint={
                    reviewed > 0
                      ? t('myDilemmas.manage.translationsReviewed', {
                          reviewed,
                          total: dilemma.translations.length,
                        })
                      : t('myDilemmas.manage.translationsAutomatic', {
                          total: dilemma.translations.length,
                        })
                  }
                />
              </Link>
            )}
            {dilemma.canBePublished && (
              <button
                type="button"
                className={styles.actionRow}
                onClick={() => setPublishing(true)}
              >
                <ActionContent
                  icon="public"
                  title={t('myDilemmas.manage.publish')}
                  hint={t('myDilemmas.manage.publishHint')}
                />
              </button>
            )}
            {standing && (
              <button
                type="button"
                className={styles.actionRow}
                onClick={() => change(api.makeMyDilemmaPrivate(dilemmaId))}
              >
                <ActionContent
                  icon="lock"
                  title={t('myDilemmas.manage.makePrivate')}
                  hint={
                    standing === 'in-exploration'
                      ? t('myDilemmas.manage.makePrivateExploringHint')
                      : t('myDilemmas.manage.makePrivateHint')
                  }
                />
              </button>
            )}
            <button type="button" className={styles.actionRow} onClick={() => setDeleting(true)}>
              <ActionContent icon="delete" title={t('myDilemmas.manage.delete')} strong />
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
          of={
            dilemma.status === 'withdrawn'
              ? 'withdrawing'
              : dilemma.status === 'publication-rejected'
                ? 'publishing'
                : undefined
          }
          reasons={[{ facts: dilemma.rejection.facts, section: dilemma.rejection.rule }]}
          onClose={() => setReasonsOpen(false)}
        />
      )}
      {publishing && underEighteen && (
        <PublishingForAdultsSheet onClose={() => setPublishing(false)} />
      )}
      {publishing && !underEighteen && dilemma && (
        <PublishSheet
          dilemma={dilemma}
          onAnswered={(answer) => {
            setPublishing(false);
            setPublished(answer);
          }}
          onBlocked={askWhyBlocked}
          onClose={() => setPublishing(false)}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t('myDilemmas.manage.deleteTitle')}
        text={
          dilemma?.visibility === 'public'
            ? t('myDilemmas.manage.deletePublicText')
            : t('myDilemmas.manage.deleteText')
        }
        confirm={t('myDilemmas.manage.deleteConfirm')}
        onConfirm={remove}
        cancel={t('myDilemmas.manage.deleteCancel')}
      />
    </div>
  );
}

/** What saving the changes of the dilemma does, by where it stands. */
function editHintOf(dilemma: Pick<MyDilemmaResponseDto, 'visibility' | 'status'>) {
  if (dilemma.status === 'publication-in-review') return 'myDilemmas.manage.editCancelsHint';
  if (dilemma.visibility === 'public') return 'myDilemmas.manage.editPublicHint';
  return 'myDilemmas.manage.editHint';
}

interface ActionContentProps {
  readonly icon: IconName;
  readonly title: string;
  readonly hint?: string;
  readonly strong?: boolean;
}

/** What a row of the actions shows: its icon, what it does and what that means. */
function ActionContent({ icon, title, hint, strong }: ActionContentProps) {
  return (
    <>
      <Icon name={icon} size={22} />
      <span className={styles.actionText}>
        <span className={styles.actionTitle} data-strong={strong}>
          {title}
        </span>
        {hint && <span className={styles.actionHint}>{hint}</span>}
      </span>
      <Icon name="chevronRight" size={20} />
    </>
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
 * it has it: games, answers, likes and reactions, or that its translation is not out; how far its
 * exploration is; and how its votes split, every language together.
 */
function PublicStatistics({ dilemma }: { readonly dilemma: MyDilemmaResponseDto }) {
  const { t, i18n } = useTranslation();
  const languages = dilemma.statistics.byLanguage;
  const [chosen, setChosen] = useState<string>();
  const shown =
    languages.find(({ language }) => language === (chosen ?? dilemma.language)) ?? languages[0];
  if (!shown) return null;
  const review = dilemma.translations.find(({ language }) => language === shown.language)?.review;
  return (
    <HowItIsDoing
      games={shown.games}
      answers={shown.answers}
      likes={shown.likes}
      topReactions={shown.topReactions}
      aside={
        languages.length > 1 ? (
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
        ) : (
          <span className={styles.caption}>
            {capitalized(languageName(shown.language, i18n.language))}
          </span>
        )
      }
      progress={!review && dilemma.exploration && <Exploration {...dilemma.exploration} />}
      insteadOfFigures={
        review && (
          <p className={styles.splitHidden}>
            {t(
              review === 'in-review'
                ? 'myDilemmas.manage.translationInReview'
                : 'myDilemmas.manage.translationRejected',
              { language: languageName(shown.language, i18n.language) },
            )}
          </p>
        )
      }
      note={t('myDilemmas.manage.splitNote', { step: ANSWERS_PER_SPLIT_CHANGE })}
    >
      <VoteSplit dilemma={dilemma} />
    </HowItIsDoing>
  );
}

/** How many people have played it, of those it takes to decide whether it enters the catalog. */
function Exploration({ players, needed }: NonNullable<MyDilemmaResponseDto['exploration']>) {
  const { t } = useTranslation();
  const share = Math.min(100, (players / needed) * 100);
  return (
    <div className={styles.exploration}>
      <span>{t('myDilemmas.manage.explored', { players, needed })}</span>
      <span aria-hidden="true" className={styles.bar}>
        <span
          className={styles.barFill}
          style={{ width: `${share}%`, '--swatch': 'var(--color-ink)' } as object}
        />
      </span>
      <span className={styles.caption}>{t('myDilemmas.manage.exploredHint', { needed })}</span>
    </div>
  );
}
