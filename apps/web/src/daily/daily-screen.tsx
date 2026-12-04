import type { DailyDilemmaDto, YourLeaguesResponseDto } from '@thelever-app/protocol';
import { useActionState, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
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

/** Where the player starts the prediction: half the world. */
const FIRST_PREDICTION = 50;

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
        <span className={styles.headerTitle}>
          {t(ambience === 'spicy' ? 'daily.labels.spicy' : 'daily.labels.classic')}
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
            league={leagues.find((league) => league.ambience === loaded.dilemma.ambience)}
          />
        ))}
    </div>
  );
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
  const [prediction, setPrediction] = useState(FIRST_PREDICTION);
  const [failed, send, sending] = useActionState(async () => {
    if (!optionId) return false;
    try {
      onVoted(
        await api.castDailyVote({
          day,
          ambience: dilemma.ambience,
          language: language as DailyDilemmaDto['language'],
          optionId,
          worldPrediction: prediction,
        }),
      );
      return false;
    } catch {
      return true;
    }
  }, false);

  return (
    <form action={send} className={styles.main} data-testid="daily-vote">
      {dilemma.name && <h1 className={styles.heading}>{dilemma.name}</h1>}
      <p className={styles.text}>{dilemma.text}</p>
      <fieldset className={styles.options}>
        <legend className={styles.label}>{t('daily.yourVote')}</legend>
        {dilemma.options.map((option) => (
          <button
            key={option.optionId}
            type="button"
            className={styles.option}
            aria-pressed={option.optionId === optionId}
            onClick={() => setOptionId(option.optionId)}
          >
            {option.text}
          </button>
        ))}
      </fieldset>
      <div className={styles.field}>
        <label htmlFor="daily-prediction">{t('daily.prediction')}</label>
        <input
          id="daily-prediction"
          type="range"
          min={0}
          max={100}
          step={5}
          value={prediction}
          onChange={(event) => setPrediction(Number(event.target.value))}
          aria-valuetext={t('daily.percent', { value: prediction })}
        />
        <output htmlFor="daily-prediction">{t('daily.percent', { value: prediction })}</output>
      </div>
      <p className={styles.note}>{t('daily.private')}</p>
      {failed && (
        <p className={styles.alert} role="alert">
          {t('roomErrors.unknown')}
        </p>
      )}
      <button type="submit" className={styles.primary} disabled={!optionId || sending}>
        {sending ? t('daily.sending') : t('daily.see')}
      </button>
    </form>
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

  return (
    <main className={styles.main} data-testid="daily-result">
      {dilemma.name && <h1 className={styles.heading}>{dilemma.name}</h1>}
      <div role="status">
        {!world.shown ? (
          <p className={styles.alert} data-testid="daily-few">
            {t('daily.firstTitle')} · {t('daily.fewBody', { needed: world.needed })}
          </p>
        ) : (
          <>
            <p className={styles.alert} data-testid="daily-same">
              {t('daily.thoughtLikeYou', { percentage: world.yours?.percentage ?? 0 })}
            </p>
            {world.yours?.predictionOff !== null && world.yours?.predictionOff !== undefined && (
              <p className={styles.note} data-testid="daily-prediction-off">
                {world.yours.predictionOff === 0
                  ? t('daily.predictionRight', { prediction: yours.worldPrediction })
                  : t('daily.predictionOff', {
                      prediction: yours.worldPrediction,
                      count: world.yours.predictionOff,
                    })}
              </p>
            )}
            <ul className={styles.bars} data-testid="daily-bars">
              {world.options.map(({ optionId, percentage }) => (
                <li key={optionId} className={styles.bar} data-yours={optionId === yours.optionId}>
                  <span className={styles.barLabel}>
                    <span>
                      {optionId === yours.optionId
                        ? t('daily.yours', { option: textOf(optionId) })
                        : textOf(optionId)}
                    </span>
                    <span data-testid="daily-percentage">
                      {t('daily.percent', { value: percentage })}
                    </span>
                  </span>
                  <span className={styles.track} aria-hidden="true">
                    <span className={styles.fill} style={{ width: `${percentage}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      {card && (
        <button type="button" className={styles.secondary} onClick={() => setSharing(true)}>
          <Icon name="iosShare" size={20} />
          {t('daily.share')}
        </button>
      )}
      <Link
        className={styles.league}
        to={league ? leaguePath(league.leagueId) : newLeaguePath(dilemma.ambience)}
      >
        <Icon name="groups" size={20} />
        {t('daily.playWithMyLeague')}
      </Link>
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
