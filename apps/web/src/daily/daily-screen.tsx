import type { DailyDilemmaDto, YourLeaguesResponseDto } from '@thelever-app/protocol';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import {
  DistributionPredictionVO,
  type PredictedShare,
} from '@thelever-app/game/distribution-prediction';
import { Icon } from '../components/icon.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useGoHome } from '../navigation/app-history.ts';
import type { CardContent } from '../results/card-content.ts';
import { ShareCardSheet } from '../results/share-card-sheet.tsx';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';
import { today } from './device-day.ts';
import { leaguePath, newLeaguePath } from './daily-paths.ts';
import styles from './daily.module.css';
import result from './daily-result.module.css';
import vote from './daily-vote.module.css';
import { PredictTheWorld } from './predict-the-world.tsx';

type Loaded =
  | { readonly status: 'loading' }
  | { readonly status: 'found'; readonly dilemma: DailyDilemmaDto }
  | { readonly status: 'none' }
  | { readonly status: 'failed' };

/**
 * /daily/:ambience: the daily dilemma of that ambience, to vote it alone and predict which share of
 * the world voted the same; once voted, the world result, the card to share and the league.
 */
export function DailyScreen() {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const goHome = useGoHome();
  const { ambience = 'classic' } = useParams();
  const language = deviceLanguage(i18n);
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [leagues, setLeagues] = useState<YourLeaguesResponseDto['leagues']>([]);
  const day = useMemo(() => today(), []);

  const show = (dilemmas: readonly DailyDilemmaDto[]) => setLoaded(loadedOf(dilemmas, ambience));

  useEffect(() => {
    let active = true;
    api.dailyDilemmas(day, language).then(
      (dilemmas) => active && setLoaded(loadedOf(dilemmas, ambience)),
      () => active && setLoaded({ status: 'failed' }),
    );
    void api.yourLeagues().then(
      (yours) => active && setLeagues(yours),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [api, day, language, ambience]);

  return (
    <div className={screen.screen}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.iconButton}
          aria-label={t('home.back')}
          onClick={goHome}
        >
          <Icon name="arrowBack" />
        </button>
        <span className={vote.heading}>
          <span className={vote.headerTitle}>
            {t('daily.dated', { date: dayOf(day, i18n.language) })}
          </span>
          {ambience === 'spicy' && (
            <span className={vote.adults}>
              <Icon name="localFireDepartment" size={15} />
              {t('daily.adults')}
            </span>
          )}
        </span>
      </header>
      {loaded.status === 'loading' && <p className={styles.note}>{t('daily.loading')}</p>}
      {loaded.status === 'none' && (
        <p className={styles.note} role="alert">
          {t('daily.none')}
        </p>
      )}
      {loaded.status === 'failed' && (
        <p className={styles.note} role="alert">
          {t('roomErrors.unknown')}
        </p>
      )}
      {loaded.status === 'found' &&
        (loaded.dilemma.yours === null ? (
          <DailyVoteForm dilemma={loaded.dilemma} day={day} language={language} onVoted={show} />
        ) : (
          <DailyResult
            dilemma={loaded.dilemma}
            league={leagues.find((league) =>
              league.dailyDilemmas.includes(loaded.dilemma.ambience),
            )}
          />
        ))}
    </div>
  );
}

/** The day as the header says it: «jueves 12». */
function dayOf(day: string, language: string): string {
  return new Intl.DateTimeFormat(language, { weekday: 'long', day: 'numeric', timeZone: 'UTC' })
    .formatToParts(new Date(`${day}T12:00:00Z`))
    .filter(({ type }) => type !== 'literal')
    .map(({ value }) => value)
    .join(' ');
}

/** The daily dilemma of the ambience among those of the day, if there is one. */
function loadedOf(dilemmas: readonly DailyDilemmaDto[], ambience: string): Loaded {
  const dilemma = dilemmas.find((each) => each.ambience === ambience);
  return dilemma ? { status: 'found', dilemma } : { status: 'none' };
}

function DailyVoteForm({
  dilemma,
  day,
  language,
  onVoted,
}: {
  readonly dilemma: DailyDilemmaDto;
  readonly day: string;
  readonly language: string;
  readonly onVoted: (dilemmas: readonly DailyDilemmaDto[]) => void;
}) {
  const { t } = useTranslation();
  const api = useRoomApi();
  const [optionId, setOptionId] = useState<string>();
  const [predicting, setPredicting] = useState(false);
  const [prediction, setPrediction] = useState<readonly PredictedShare[]>(
    () => DistributionPredictionVO.even(dilemma.options.map(({ optionId: id }) => id)).shares,
  );
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const send = async () => {
    if (!optionId) return;
    setSending(true);
    setFailed(false);
    try {
      onVoted(
        await api.castDailyVote({
          day,
          ambience: dilemma.ambience,
          language: language as DailyDilemmaDto['language'],
          optionId,
          worldPrediction: [...prediction],
        }),
      );
    } catch {
      setFailed(true);
      setSending(false);
    }
  };

  if (predicting && optionId) {
    return (
      <div className={vote.form} data-testid="daily-vote">
        {failed && (
          <p className={vote.alert} role="alert">
            {t('roomErrors.unknown')}
          </p>
        )}
        <PredictTheWorld
          dilemma={dilemma}
          vote={optionId}
          prediction={prediction}
          isSending={sending}
          onChange={setPrediction}
          onBack={() => setPredicting(false)}
          onReady={() => void send()}
          nextLabel={sending ? t('daily.sending') : t('daily.see')}
        />
      </div>
    );
  }

  return (
    <div className={vote.form} data-testid="daily-vote">
      <main className={vote.main}>
        <div className={vote.dilemma}>
          <h1 className={vote.title}>{dilemma.name ?? dilemma.text}</h1>
          {dilemma.name && <p className={vote.text}>{dilemma.text}</p>}
        </div>
        <fieldset className={vote.options}>
          <legend className={vote.legend}>{t('daily.yourVote')}</legend>
          {dilemma.options.map((option) => (
            <button
              key={option.optionId}
              type="button"
              className={vote.option}
              aria-pressed={option.optionId === optionId}
              onClick={() => setOptionId(option.optionId)}
            >
              {option.text}
            </button>
          ))}
        </fieldset>
        <p className={vote.note}>{t('daily.private')}</p>
      </main>
      <footer className={vote.footer}>
        <button
          type="button"
          className={vote.submit}
          disabled={!optionId}
          onClick={() => setPredicting(true)}
        >
          {t('dilemma.continue')}
        </button>
      </footer>
    </div>
  );
}

function DailyResult({
  dilemma,
  league,
}: {
  readonly dilemma: DailyDilemmaDto;
  readonly league: YourLeaguesResponseDto['leagues'][number] | undefined;
}) {
  const { t } = useTranslation();
  const [sharing, setSharing] = useState(false);
  const [showVote, setShowVote] = useState(false);
  const yours = dilemma.yours!;
  const world = yours.world;
  const textOf = (optionId: string) =>
    dilemma.options.find((option) => option.optionId === optionId)?.text ?? '';

  const card: CardContent | undefined = world.shown
    ? {
        eyebrow: t('daily.card.eyebrow'),
        headline: dilemma.name ?? dilemma.text,
        subline:
          showVote && world.yours
            ? t('daily.card.thoughtLike', { percentage: world.yours.percentage })
            : null,
        sections: [
          {
            kind: 'dilemma',
            label: t('daily.card.world'),
            text: dilemma.text,
            bars: world.options.map(({ optionId, percentage }, index) => ({
              text:
                showVote && optionId === yours.optionId
                  ? t('daily.card.yourVote', { option: textOf(optionId) })
                  : textOf(optionId),
              percent: percentage,
              color:
                world.options.length === 2
                  ? `var(--color-option-${'ab'[index]})`
                  : `var(--color-option-${index + 1})`,
            })),
          },
        ],
        footer: 'thelever.app',
      }
    : undefined;

  const predictedShareOf = (optionId: string) =>
    yours.worldPrediction?.find((predicted) => predicted.optionId === optionId)?.share;
  const points = world.shown ? (world.yours?.points ?? null) : null;
  return (
    <main className={result.main} data-testid="daily-result">
      <h1 className={result.question}>{dilemma.text}</h1>
      <div role="status" className={result.status}>
        {!world.shown ? (
          <div className={result.few} data-testid="daily-few">
            <Icon name="hourglass" size={24} />
            <span className={result.fewText}>
              <span className={result.fewTitle}>{t('daily.firstTitle')}</span>
              <span className={result.fewBody}>{t('daily.fewBody', { needed: world.needed })}</span>
            </span>
          </div>
        ) : (
          <>
            <div className={result.same} data-testid="daily-same">
              <span className={result.samePercent}>
                {t('daily.result.percent', { percentage: world.yours?.percentage ?? 0 })}
              </span>
              <span className={result.sameLine}>{t('daily.result.thoughtLike')}</span>
            </div>
            <div className={result.world}>
              <ul className={result.bars} data-testid="daily-bars">
                {world.options.map(({ optionId, percentage }) => (
                  <li
                    key={optionId}
                    className={result.bar}
                    data-yours={optionId === yours.optionId}
                  >
                    <span className={result.barLabel}>
                      <span className={result.barText}>
                        {optionId === yours.optionId
                          ? t('daily.yours', { option: textOf(optionId) })
                          : textOf(optionId)}
                      </span>
                      <span className={result.barPercent} data-testid="daily-percentage">
                        {t('daily.percent', { value: percentage })}
                      </span>
                    </span>
                    <span className={result.marked} aria-hidden="true">
                      <span className={result.track}>
                        <span className={result.fill} style={{ width: `${percentage}%` }} />
                      </span>
                      {predictedShareOf(optionId) !== undefined && (
                        <span
                          className={result.mark}
                          style={{ left: `${predictedShareOf(optionId)}%` }}
                        />
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <p className={result.note}>{t('daily.worldAnswers', { count: world.answers })}</p>
            </div>
            {points !== null && (
              <div
                className={result.yourPrediction}
                data-testid="daily-prediction-points"
                data-points={points}
              >
                <span className={result.yourPredictionText}>
                  <span className={result.yourPredictionTitle}>{t('reveal.yourPrediction')}</span>
                  <span className={result.yourPredictionHint}>
                    {t('reveal.yourPredictionHint')}
                  </span>
                </span>
                <span className={result.yourPoints}>{t('world.points', { points })}</span>
              </div>
            )}
          </>
        )}
      </div>
      <div className={result.actions}>
        <Link
          className={result.primary}
          to={
            league ? leaguePath(league.leagueId, dilemma.ambience) : newLeaguePath(dilemma.ambience)
          }
        >
          <Icon name="groups" size={20} />
          {t('daily.playWithMyLeague')}
        </Link>
        {card && (
          <button type="button" className={result.secondary} onClick={() => setSharing(true)}>
            <Icon name="iosShare" size={20} />
            {t('daily.share')}
          </button>
        )}
      </div>
      {card && (
        <ShareCardSheet
          open={sharing}
          onOpenChange={setSharing}
          title={t('daily.card.title')}
          content={card}
          fileName="thelever-daily.png"
        >
          <label className={styles.member}>
            <input
              type="checkbox"
              checked={showVote}
              onChange={(event) => setShowVote(event.target.checked)}
              data-testid="daily-show-vote"
            />
            {t('daily.card.showVote')}
          </label>
          {showVote && (
            <p className={styles.note} data-testid="daily-vote-warning">
              {t('daily.card.warning')}
            </p>
          )}
        </ShareCardSheet>
      )}
    </main>
  );
}
