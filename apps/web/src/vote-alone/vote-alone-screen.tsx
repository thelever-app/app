import {
  type DilemmaPreviewResponseDto,
  GAP_MARKER,
  LanguageDto,
  type WorldResultResponseDto,
} from '@thelever-app/protocol';
import {
  DistributionPredictionVO,
  type PredictedShare,
} from '@thelever-app/game/distribution-prediction';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { Icon } from '../components/icon.tsx';
import { RefusalScreen } from '../components/refusal-screen.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import { InlineAlert, ScreenNote } from '../components/screen-note.tsx';
import styles from '../daily/alone.module.css';
import { worldCardOf } from '../daily/daily-card.ts';
import { PredictTheWorld } from '../daily/predict-the-world.tsx';
import { WorldCardSheet } from '../daily/world-card-sheet.tsx';
import { FewWorldAnswers, WorldResult } from '../daily/world-result.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { DilemmaCard } from '../screens/dilemma-card.tsx';
import { dilemmaCardLink } from '../share-dilemma/dilemma-link.ts';
import { ShareDilemma } from '../share-dilemma/share-dilemma.tsx';
import { useAccessGate } from '../screens/use-access-gate.tsx';
import { type WorldVote, type WorldVotes, worldVotes } from './world-votes.ts';
import { useGoBack, useGoHome } from '../navigation/app-history.ts';
import { CATALOG_PATH, catalogDilemmaPath, catalogRoomPath } from '../catalog/catalog-paths.ts';

/** The votes alone of this device, kept in its storage. */
const DEVICE_VOTES = worldVotes();

/**
 * The page of the public web the link came from, to read the arguments again: only a path of the
 * web itself, /{language}/…, never another site, whatever the link says.
 */
function webPathOf(back: string | null): string | undefined {
  if (!back) return undefined;
  const [, language, rest] = /^\/([a-z]{2})\/([^/\\][^\\]*)?$/.exec(back) ?? [];
  return language && LanguageDto.safeParse(language).success && !rest?.startsWith('/')
    ? back
    : undefined;
}

type Preview =
  | { readonly status: 'loading' }
  | { readonly status: 'found'; readonly dilemma: DilemmaPreviewResponseDto }
  | { readonly status: 'not-found' }
  | { readonly status: 'failed' };

interface VoteAloneScreenProps {
  /** Where the device keeps what it voted alone; its storage unless a test gives another. */
  readonly votes?: WorldVotes;
}

/**
 * /vote/:publicId, where «Vote and see what the world did» of a public page leads, and «Votar a
 * solas» of the catalog with `from=catalog`: the dilemma to vote alone and predict which share of
 * the world voted the same, and then the world result. The device keeps its vote and its
 * prediction, and asks for the result with them. Once the result shows how the world voted, the
 * visitor shares its card, which goes with the link of the dilemma; until then, the dilemma. A
 * dilemma its link does not let vote alone, as one for adults, opens in its detail of the catalog.
 */
export function VoteAloneScreen({ votes = DEVICE_VOTES }: VoteAloneScreenProps) {
  const { t } = useTranslation();
  const goHome = useGoHome();
  const { publicId = '' } = useParams();
  const [search] = useSearchParams();
  const back = webPathOf(search.get('back'));
  const fromCatalog = search.get('from') === 'catalog';
  const backToCatalog = useGoBack(CATALOG_PATH);
  const api = useRoomApi();
  const kept = useSyncExternalStore(votes.subscribe, () => votes.voteOf(publicId));
  // The answer keeps the public id it answers: while it answers another one, the screen is loading.
  const [answer, setAnswer] = useState<{ readonly publicId: string; readonly preview: Preview }>();
  // Back to the page of the web it came from, outside the app, to the catalog, or to the start.
  const leave = () =>
    back ? window.location.assign(back) : fromCatalog ? backToCatalog() : goHome();
  // Whoever came by a link without the access code writes it before seeing the dilemma.
  const { withAccess, accessCodeScreen } = useAccessGate(leave);

  useEffect(() => {
    let current = true;
    withAccess(() => api.previewDilemma(publicId, fromCatalog ? 'catalog' : undefined)).then(
      (dilemma) => {
        // Without a dilemma, the visitor went back from the access code, and leaves the screen.
        if (current && dilemma) setAnswer({ publicId, preview: { status: 'found', dilemma } });
      },
      (error: unknown) => {
        if (!current) return;
        const notFound = error instanceof RoomApiError && error.code === 'dilemma-not-found';
        setAnswer({ publicId, preview: { status: notFound ? 'not-found' : 'failed' } });
      },
    );
    return () => {
      current = false;
    };
  }, [api, publicId, fromCatalog, withAccess]);
  const preview: Preview = answer?.publicId === publicId ? answer.preview : { status: 'loading' };
  // A vote of an earlier version of the dilemma does not count for this one: it is voted again.
  const vote =
    preview.status === 'found' && kept?.version === preview.dilemma.version ? kept : undefined;

  // A link does not let vote alone a dilemma for adults or a compromising one: its detail in the
  // catalog opens instead, which knows the age of who asks, and says so if it is gone.
  if (preview.status === 'not-found' && !fromCatalog) {
    return <Navigate to={catalogDilemmaPath(publicId)} replace />;
  }
  // Gone from the catalog, or one with the gap, which needs a group: the same for the visitor.
  if (preview.status === 'not-found') {
    return (
      <RefusalScreen
        onBack={leave}
        backLabel={t('home.back')}
        title={t('voteAlone.unavailable.title')}
        text={t('voteAlone.unavailable.text')}
        action={{ label: t('gameMenu.home'), onClick: () => goHome() }}
      />
    );
  }

  return (
    <div className={styles.screen}>
      <div className={styles.top}>
        <ScreenHeader back={leave} backLabel={t('home.back')} />
        {preview.status === 'found' && preview.dilemma.name && (
          <p className={styles.context} data-testid="vote-alone-name">
            {preview.dilemma.name}
          </p>
        )}
      </div>
      {preview.status === 'loading' && (
        <ScreenNote role="status">{t('voteAlone.loading')}</ScreenNote>
      )}
      {preview.status === 'failed' && (
        <ScreenNote role="alert">{t('roomErrors.unknown')}</ScreenNote>
      )}
      {preview.status === 'found' &&
        (vote ? (
          <WorldResultView
            publicId={publicId}
            dilemma={preview.dilemma}
            vote={vote}
            back={back}
            fromCatalog={fromCatalog}
            withAccess={withAccess}
          />
        ) : (
          <VoteForm
            publicId={publicId}
            dilemma={preview.dilemma}
            votes={votes}
            fromCatalog={fromCatalog}
            withAccess={withAccess}
          />
        ))}
      {accessCodeScreen}
    </div>
  );
}

type WithAccess = <T>(call: () => Promise<T>) => Promise<T | undefined>;

interface VoteFormProps {
  readonly publicId: string;
  readonly dilemma: DilemmaPreviewResponseDto;
  readonly votes: WorldVotes;
  readonly fromCatalog: boolean;
  readonly withAccess: WithAccess;
}

/** The dilemma, its options to vote in private and then, as in an anonymous room, the prediction of the world. */
function VoteForm({ publicId, dilemma, votes, fromCatalog, withAccess }: VoteFormProps) {
  const { t } = useTranslation();
  const api = useRoomApi();
  const [optionId, setOptionId] = useState<string>();
  const [predicting, setPredicting] = useState(false);
  const [prediction, setPrediction] = useState<readonly PredictedShare[]>(
    () => DistributionPredictionVO.even(dilemma.options.map(({ optionId: id }) => id)).shares,
  );
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const someone = t('voteAlone.someoneInYourGroup');

  const send = async () => {
    if (!optionId) return;
    setSending(true);
    setFailed(false);
    try {
      const voted = await withAccess(async () => {
        await api.voteAlone(publicId, optionId, fromCatalog);
        return true;
      });
      // The visitor went back from the access code: nothing was voted.
      if (!voted) {
        setSending(false);
        return;
      }
    } catch (error) {
      // A vote the server already counted, from this device or another one, is a vote all the same.
      if (!(error instanceof RoomApiError && error.code === 'already-voted')) {
        setFailed(true);
        setSending(false);
        return;
      }
    }
    votes.save(publicId, { optionId, prediction: [...prediction], version: dilemma.version });
  };

  return (
    <div className={styles.step} data-testid="vote-alone">
      {predicting && optionId ? (
        <>
          {failed && <InlineAlert>{t('roomErrors.unknown')}</InlineAlert>}
          <PredictTheWorld
            dilemma={dilemma}
            vote={optionId}
            prediction={prediction}
            personInTheGap={someone}
            isSending={sending}
            onChange={setPrediction}
            onBack={() => setPredicting(false)}
            onReady={() => void send()}
            nextLabel={sending ? t('voteAlone.sending') : t('voteAlone.see')}
          />
        </>
      ) : (
        <DilemmaCard
          dilemma={{
            ...dilemma,
            options: [...dilemma.options],
            personInTheGap: null,
            private: false,
          }}
          personInTheGap={someone}
          savedVote={optionId}
          anonymous
          privacy={t('voteAlone.private')}
          onContinue={(chosen) => {
            setOptionId(chosen);
            setPredicting(true);
          }}
        />
      )}
    </div>
  );
}

interface WorldResultViewProps {
  readonly publicId: string;
  readonly dilemma: DilemmaPreviewResponseDto;
  readonly vote: WorldVote;
  readonly back: string | undefined;
  readonly fromCatalog: boolean;
  readonly withAccess: WithAccess;
}

/** How the world voted, for the vote and the prediction of the device, and where to go from there. */
function WorldResultView({
  publicId,
  dilemma,
  vote,
  back,
  fromCatalog,
  withAccess,
}: WorldResultViewProps) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const [result, setResult] = useState<WorldResultResponseDto | 'failed'>();
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let current = true;
    withAccess(() => api.worldResult(publicId, vote.optionId, vote.prediction, fromCatalog)).then(
      (answer) => {
        if (current && answer) setResult(answer);
      },
      () => {
        if (current) setResult('failed');
      },
    );
    return () => {
      current = false;
    };
  }, [api, publicId, vote, fromCatalog, withAccess]);

  // In the bars and on the card, the gap "someone in the group" in words, as everywhere a group is
  // not playing.
  const textIn = (text: string) => text.replaceAll(GAP_MARKER, t('voteAlone.someoneInYourGroup'));
  const textOf = (optionId: string) =>
    textIn(dilemma.options.find((option) => option.optionId === optionId)?.text ?? '');

  const shown = result !== undefined && result !== 'failed' && result.shown ? result : undefined;
  // Whatever the server answered that is not a result to show: too few answers, or none at all.
  const withoutResult = result !== undefined && !shown;
  // The card goes with the link of its dilemma.
  const link = dilemmaCardLink(
    { publicId, language: dilemma.language },
    'dilemma',
    window.location.origin,
  );

  return (
    <>
      <main className={styles.result} data-testid="world-result" tabIndex={0}>
        <h1 className={styles.name}>
          <DilemmaText text={dilemma.text} personInTheGap={t('voteAlone.someoneInYourGroup')} />
        </h1>
        {/* Read out as it comes, since the form the visitor sent is gone. */}
        <div role="status" className={styles.status}>
          {result === undefined && <ScreenNote>{t('voteAlone.loadingResult')}</ScreenNote>}
          {result === 'failed' && <InlineAlert>{t('roomErrors.unknown')}</InlineAlert>}
          {result !== undefined && result !== 'failed' && !result.shown && (
            <FewWorldAnswers answers={result.answers} needed={result.needed} />
          )}
          {result !== undefined && result !== 'failed' && result.shown && (
            <WorldResult
              options={result.options.map(({ optionId, percentage }) => ({
                optionId,
                text: textOf(optionId),
                percentage,
              }))}
              vote={vote.optionId}
              prediction={vote.prediction}
              percentage={result.yours.percentage}
              points={result.yours.points}
              answers={t('voteAlone.answers', { count: result.answers })}
              testIds="world"
            />
          )}
        </div>
      </main>
      <footer className={styles.footer}>
        <Link
          className={styles.primary}
          to={fromCatalog ? catalogRoomPath(publicId) : `/new/${publicId}`}
        >
          <Icon name="groups" size={20} />
          {t('voteAlone.play')}
        </Link>
        {shown && (
          <button type="button" className={styles.secondary} onClick={() => setSharing(true)}>
            <Icon name="iosShare" size={20} />
            {t('daily.share')}
          </button>
        )}
        {/* Without a result to show, the dilemma is what there is to share. */}
        {withoutResult && (
          <ShareDilemma
            dilemma={{ publicId, language: dilemma.language, text: dilemma.text }}
            someone={t('voteAlone.someoneInYourGroup')}
          />
        )}
        {back && (
          <a className={styles.secondary} href={back}>
            {t('voteAlone.arguments')}
            <Icon name="openInNew" size={20} />
          </a>
        )}
      </footer>
      {shown && (
        <WorldCardSheet
          open={sharing}
          onOpenChange={setSharing}
          cardOf={(showVote) =>
            worldCardOf(
              {
                eyebrow: dilemma.name ? [dilemma.name] : [],
                text: textIn(dilemma.text),
                options: dilemma.options.map(({ optionId }) => ({
                  optionId,
                  text: textOf(optionId),
                })),
                world: {
                  answers: shown.answers,
                  options: shown.options,
                  likeThePlayer: shown.yours.percentage,
                },
                voted: vote.optionId,
              },
              showVote,
              t,
              i18n.language,
            )
          }
          link={link}
          fileName="thelever-dilemma.png"
        />
      )}
    </>
  );
}
