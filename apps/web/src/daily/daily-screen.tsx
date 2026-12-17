import type {
  CastDailyVoteResponseDto,
  DailyDilemmaDto,
  YourLeaguesResponseDto,
} from '@thelever-app/protocol';
import { useEffect, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { SEND_PATH } from '../sent-game/sent-game-paths.ts';
import type { SendDilemma } from '../sent-game/send-screen.tsx';
import {
  DistributionPredictionVO,
  type PredictedShare,
} from '@thelever-app/game/distribution-prediction';
import { AdultsBadge } from '../components/adults-badge.tsx';
import { Icon } from '../components/icon.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import { InlineAlert, ScreenNote } from '../components/screen-note.tsx';
import { Switch } from '../components/switch.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useGoHome } from '../navigation/app-history.ts';
import { ShareCardSheet } from '../results/share-card-sheet.tsx';
import { useRoomApi } from '../room/room-api-context.tsx';
import { useBrowserNotices } from '../reminder/browser-notices.tsx';
import { DailyReminderOffer } from '../reminder/daily-reminder-sheets.tsx';
import { FeedbackRequest } from '../feedback/feedback-request.tsx';
import { DilemmaCard } from '../screens/dilemma-card.tsx';
import { dailyCardOf } from './daily-card.ts';
import type { CardContent } from '../results/card-content.ts';
import { deviceTimeZone, today } from './device-day.ts';
import rows from '../screens/home-rows.module.css';
import { newLeaguePath } from './daily-paths.ts';
import styles from './alone.module.css';
import { PredictTheWorld } from './predict-the-world.tsx';
import { FewWorldAnswers, WorldResult } from './world-result.tsx';
import { WorldRankingRow } from './world-ranking-row.tsx';
import { YourLeagueRow } from './your-league-row.tsx';

type Loaded =
  | { readonly status: 'loading' }
  | { readonly status: 'found'; readonly dilemma: DailyDilemmaDto }
  | { readonly status: 'none' }
  | { readonly status: 'failed' };

/**
 * /daily/:ambience: the daily dilemma of that ambience, to vote it alone as in an anonymous room and
 * predict how the world split; once voted, the world result, the card to share and the leagues of
 * the device that play it.
 */
export function DailyScreen() {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const goHome = useGoHome();
  const { ambience = 'classic' } = useParams();
  const language = deviceLanguage(i18n);
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  // Undefined while they are asked for; none, if they cannot be.
  const [leagues, setLeagues] = useState<YourLeaguesResponseDto['leagues'] | undefined>(undefined);
  const day = useMemo(() => today(), []);
  const notices = useBrowserNotices();
  // The first vote of a daily dilemma offers the daily reminder, where the browser can take it.
  const [offering, setOffering] = useState(false);
  // The vote finished the daily dilemma, which may ask for feedback unless it offers the reminder.
  const [finished, setFinished] = useState<{ readonly offers: boolean }>();

  const show = ({ dilemmas, offerReminder }: CastDailyVoteResponseDto) => {
    const offers = offerReminder && notices.here() !== 'unavailable';
    setLoaded(loadedOf(dilemmas, ambience));
    setOffering(offers);
    setFinished({ offers });
  };

  useEffect(() => {
    let active = true;
    api.dailyDilemmas(day, language).then(
      (dilemmas) => active && setLoaded(loadedOf(dilemmas, ambience)),
      () => active && setLoaded({ status: 'failed' }),
    );
    void api.yourLeagues().then(
      (yours) => active && setLeagues(yours),
      () => active && setLeagues((shown) => shown ?? []),
    );
    return () => {
      active = false;
    };
  }, [api, day, language, ambience]);

  return (
    <div className={styles.screen}>
      <div className={styles.top}>
        <ScreenHeader back={goHome} backLabel={t('home.back')} />
        <p className={styles.context}>
          {t('daily.dated', { date: dayOf(day, i18n.language) })}
          {ambience === 'spicy' && <AdultsBadge />}
        </p>
      </div>
      {loaded.status === 'loading' && <ScreenNote role="status">{t('daily.loading')}</ScreenNote>}
      {loaded.status === 'none' && <ScreenNote role="alert">{t('daily.none')}</ScreenNote>}
      {loaded.status === 'failed' && (
        <ScreenNote role="alert">{t('roomErrors.unknown')}</ScreenNote>
      )}
      {loaded.status === 'found' &&
        (loaded.dilemma.yours === null ? (
          <DailyVote dilemma={loaded.dilemma} day={day} language={language} onVoted={show} />
        ) : (
          <DailyResult
            dilemma={loaded.dilemma}
            day={day}
            leagues={leagues?.filter((league) =>
              league.dailyDilemmas.includes(loaded.dilemma.ambience),
            )}
          />
        ))}
      {offering && <DailyReminderOffer onClose={() => setOffering(false)} />}
      {finished && (
        <FeedbackRequest
          key={`daily-${day}-${ambience}`}
          experience={`daily-${day}-${ambience}`}
          moment="daily-result"
          ambience={ambience === 'spicy' ? 'spicy' : 'classic'}
          waits={finished.offers}
        />
      )}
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

/** The vote, as the dilemma of a round, and then the prediction of the world, as in an anonymous room. */
function DailyVote({
  dilemma,
  day,
  language,
  onVoted,
}: {
  readonly dilemma: DailyDilemmaDto;
  readonly day: string;
  readonly language: string;
  readonly onVoted: (voted: CastDailyVoteResponseDto) => void;
}) {
  const { t } = useTranslation();
  const api = useRoomApi();
  const [searchParams] = useSearchParams();
  // The option chosen in the widget of another website arrives chosen, by its position from 1,
  // which is the same in every translation, if today's dilemma has it.
  const [optionId, setOptionId] = useState(() => {
    const position = searchParams.get('option') ?? '';
    return /^[1-9]\d*$/.test(position)
      ? dilemma.options[Number(position) - 1]?.optionId
      : undefined;
  });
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
          timeZone: deviceTimeZone(),
        }),
      );
    } catch {
      setFailed(true);
      setSending(false);
    }
  };

  return (
    <div className={styles.step} data-testid="daily-vote">
      {predicting && optionId ? (
        <>
          {failed && <InlineAlert>{t('roomErrors.unknown')}</InlineAlert>}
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
        </>
      ) : (
        <DilemmaCard
          dilemma={{
            ...dilemma,
            options: [...dilemma.options],
            personInTheGap: null,
            private: false,
          }}
          savedVote={optionId}
          anonymous
          privacy={t('daily.private')}
          onContinue={(vote) => {
            setOptionId(vote);
            setPredicting(true);
          }}
        />
      )}
    </div>
  );
}

function DailyResult({
  dilemma,
  day,
  leagues,
}: {
  readonly dilemma: DailyDilemmaDto;
  /** The day of the dilemma, as the card dates it. */
  readonly day: string;
  /** The leagues of the device that play this daily dilemma; undefined while they load. */
  readonly leagues: YourLeaguesResponseDto['leagues'] | undefined;
}) {
  const { t, i18n } = useTranslation();
  const leaguesId = useId();
  const [sharing, setSharing] = useState(false);
  const [showVote, setShowVote] = useState(false);
  const navigate = useNavigate();
  const yours = dilemma.yours!;
  const sendToAGroup = () => {
    const state: SendDilemma = {
      ambience: dilemma.ambience,
      dilemma: { dilemmaId: dilemma.dilemmaId, text: dilemma.text, from: 'daily' },
    };
    void navigate(SEND_PATH, { state });
  };
  const world = yours.world;
  const textOf = (optionId: string) =>
    dilemma.options.find((option) => option.optionId === optionId)?.text ?? '';

  // A new card on each render would be drawn again each time: it stays the same object until what
  // it says changes, as at the end of a game.
  const said = JSON.stringify(dailyCardOf(dilemma, day, showVote, t, i18n.language) ?? null);
  const card = useMemo(() => JSON.parse(said) as CardContent | null, [said]);

  return (
    <>
      <main className={styles.result} data-testid="daily-result" tabIndex={0}>
        <h1 className={styles.name}>{dilemma.text}</h1>
        <div role="status" className={styles.status}>
          {!world.shown ? (
            <FewWorldAnswers answers={world.answers} needed={world.needed} testId="daily-few" />
          ) : (
            <WorldResult
              options={world.options.map(({ optionId, percentage }) => ({
                optionId,
                text: textOf(optionId),
                percentage,
              }))}
              vote={yours.optionId}
              prediction={yours.worldPrediction}
              percentage={world.yours?.percentage ?? 0}
              points={world.yours?.points ?? null}
              answers={t('daily.worldAnswers', { count: world.answers })}
              testIds="daily"
            />
          )}
        </div>
        <WorldRankingRow
          day={day}
          ambience={dilemma.ambience}
          predicted={yours.worldPrediction !== null}
        />
        {/* Where this vote also counts: each league that plays the dilemma, at it; none is picked. */}
        {leagues && (
          <section aria-labelledby={leaguesId} className={styles.leagues}>
            <h2 id={leaguesId} className={rows.label}>
              {t('daily.yourLeagues')}
            </h2>
            {leagues.length > 0 ? (
              <ul className={rows.rows} aria-labelledby={leaguesId}>
                {leagues.map((league) => (
                  <li key={league.leagueId}>
                    <YourLeagueRow league={league} at={dilemma.ambience} />
                  </li>
                ))}
              </ul>
            ) : (
              <Link className={styles.secondary} to={newLeaguePath(dilemma.ambience)}>
                <Icon name="add" size={20} />
                {t('daily.createLeague')}
              </Link>
            )}
          </section>
        )}
      </main>
      <footer className={styles.footer}>
        <button type="button" className={styles.primary} onClick={sendToAGroup}>
          <Icon name="groupAdd" size={20} />
          {t('daily.sendToGroup')}
        </button>
        {card && (
          <button type="button" className={styles.secondary} onClick={() => setSharing(true)}>
            <Icon name="iosShare" size={20} />
            {t('daily.share')}
          </button>
        )}
      </footer>
      {card && (
        <ShareCardSheet
          open={sharing}
          onOpenChange={setSharing}
          title={t('daily.card.title')}
          content={card}
          fileName="thelever-daily.png"
        >
          <label className={styles.showVote}>
            <span>{t('daily.card.showVote')}</span>
            <Switch
              checked={showVote}
              onChange={(event) => setShowVote(event.target.checked)}
              data-testid="daily-show-vote"
            />
          </label>
          {showVote ? (
            <p className={styles.warning} data-testid="daily-vote-warning">
              {t('daily.card.warning')}
            </p>
          ) : (
            <p className={styles.warning}>{t('daily.card.voteHidden')}</p>
          )}
        </ShareCardSheet>
      )}
    </>
  );
}
