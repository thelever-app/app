import type {
  LeagueAmbienceDto,
  LeagueDto,
  LeaguePreviewDto,
  ReportReasonDto,
} from '@thelever-app/protocol';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Location, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';
import { FailedNotice } from '../components/failed-notice.tsx';
import { Icon } from '../components/icon.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import { ScreenNote } from '../components/screen-note.tsx';
import { SelfPlayerIdProvider } from '../components/self-player.tsx';
import { deviceTimeZone } from '../daily/device-day.ts';
import { leaguePath } from '../daily/daily-paths.ts';
import { ProfileSheet } from '../lobby/profile-sheet.tsx';
import type { Shared } from '../game/game-menu.tsx';
import { GameToast } from '../game/game-toast.tsx';
import { MomentToast } from '../game/report-thanks.tsx';
import { ReportSheet } from '../game/report-sheet.tsx';
import toast from '../screens/dilemma-screen.module.css';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useGoHome } from '../navigation/app-history.ts';
import { useBrowserNotices } from '../reminder/browser-notices.tsx';
import { DailyReminderOffer } from '../reminder/daily-reminder-sheets.tsx';
import type { AnswerDraft } from '../room/room-provider.tsx';
import { type RoomApi, RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { DilemmaScreen } from '../screens/dilemma-screen.tsx';
import screen from '../screens/screen.module.css';
import { shareWithLink, wasShared } from '../sent-game/share-sent-game.ts';
import { JoinLeague, type LeagueRefusal, LeagueRefused } from './join-league.tsx';
import { type LeagueDestination, LeagueHome } from './league-home.tsx';
import { LeagueMenu, MembersSheet } from './league-menu.tsx';
import { LeagueReveal } from './league-reveal.tsx';
import {
  answeredAmong,
  leaguePlayOf,
  nextOf,
  predictionsAbout,
  stepOf,
  toPredictOf,
  type Today,
} from './league-view.ts';
import { LeagueWeek } from './league-week.tsx';
import { LeagueWorldPrediction } from './league-world-prediction.tsx';

type Loaded =
  | { readonly status: 'loading' }
  | { readonly status: 'preview'; readonly preview: LeaguePreviewDto }
  | {
      readonly status: 'refused';
      readonly refusal: LeagueRefusal;
      readonly preview: LeaguePreviewDto | undefined;
    }
  | { readonly status: 'member'; readonly league: LeagueDto }
  | { readonly status: 'failed' };

/** Why the server keeps the device out of the league, as the link shows it. */
function refusalOf(error: unknown): LeagueRefusal | undefined {
  const code = error instanceof RoomApiError ? error.code : undefined;
  if (code === 'league-not-found') return 'gone';
  if (code === 'adults-only-league') return 'adults';
  if (code === 'taken-out-of-the-league') return 'taken-out';
  if (code === 'league-full') return 'full';
  return undefined;
}

/**
 * What the link shows the device: the league if it is in it, the league to join it if it is not,
 * or why it cannot come in.
 */
async function loadedOf(api: RoomApi, leagueId: string, language: string): Promise<Loaded> {
  let preview: LeaguePreviewDto | undefined;
  try {
    preview = await api.leaguePreview(leagueId);
    if (preview.takenOut) return { status: 'refused', refusal: 'taken-out', preview };
    if (!preview.member) {
      return preview.full
        ? { status: 'refused', refusal: 'full', preview }
        : { status: 'preview', preview };
    }
    return { status: 'member', league: await api.league(leagueId, language) };
  } catch (error) {
    const refusal = refusalOf(error);
    return refusal ? { status: 'refused', refusal, preview } : { status: 'failed' };
  }
}

/**
 * /league/:leagueId: the link of a league. Whoever is not in it sees it, joins and plays the day; a
 * member sees its home, from which they play each daily dilemma of today and see its reveal, the
 * reveals of yesterday and the week, and from the menu tells the league who is missing, shares its
 * link, rests in it and leaves it, or deletes it once nobody else is in it. Whoever manages it takes
 * members out and brings them back.
 */
export function LeagueScreen() {
  const { leagueId = '' } = useParams();
  const api = useRoomApi();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const language = deviceLanguage(i18n);
  const goHome = useGoHome();
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });

  const load = useCallback(
    () =>
      loadedOf(api, leagueId, language).then((next) => {
        // A league on screen stays there when reading it again fails.
        setLoaded((now) => (next.status === 'failed' && now.status === 'member' ? now : next));
      }),
    [api, leagueId, language],
  );

  useEffect(() => {
    let active = true;
    void loadedOf(api, leagueId, language).then((next) => active && setLoaded(next));
    // Read again while on screen, but for a failure: the reveal of the day fills in meanwhile.
    const again = () => {
      if (document.visibilityState !== 'visible') return;
      void loadedOf(api, leagueId, language).then(
        (next) => active && next.status !== 'failed' && setLoaded(next),
      );
    };
    document.addEventListener('visibilitychange', again);
    const every = setInterval(again, REFRESH_MS);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', again);
      clearInterval(every);
    };
  }, [api, leagueId, language]);

  switch (loaded.status) {
    case 'loading':
      return (
        <div className={screen.screen} aria-busy="true">
          <ScreenHeader back={goHome} backLabel={t('home.back')} />
          <ScreenNote role="status">{t('league.loading')}</ScreenNote>
        </div>
      );
    case 'failed':
      return (
        <div className={screen.screen}>
          <ScreenHeader back={goHome} backLabel={t('home.back')} />
          <ScreenNote role="alert">{t('roomErrors.unknown')}</ScreenNote>
        </div>
      );
    case 'refused':
      return <LeagueRefused refusal={loaded.refusal} preview={loaded.preview} onHome={goHome} />;
    case 'preview':
      return (
        <JoinLeague
          preview={loaded.preview}
          onJoined={() => {
            // Whoever joins plays the day at once: its first daily dilemma, then its reveal.
            void navigate(leaguePath(leagueId, loaded.preview.dailyDilemmas[0]), {
              replace: true,
            });
            void load();
          }}
          onRefused={(refusal) =>
            setLoaded({ status: 'refused', refusal, preview: loaded.preview })
          }
          onHome={goHome}
        />
      );
    case 'member':
      return (
        <SelfPlayerIdProvider playerId={loaded.league.youId}>
          <MemberLeague
            key={loaded.league.today[0]?.day ?? 'none'}
            league={loaded.league}
            onChange={() => load()}
            onHome={goHome}
          />
        </SelfPlayerIdProvider>
      );
  }
}

/** Whether the server refused an answer because who plays in the league changed meanwhile. */
function leagueChanged(error: unknown): boolean {
  return (
    error instanceof RoomApiError &&
    (error.code === 'predictions-missing' || error.code === 'player-not-predictable')
  );
}

/** How often an open league is read again, while it is on screen: the reveal fills in meanwhile. */
const REFRESH_MS = 30_000;

/** The daily dilemma the address opens the league on, if any. */
function chosenOf(dilemma: string | null): LeagueAmbienceDto | undefined {
  return dilemma === 'classic' || dilemma === 'spicy' ? dilemma : undefined;
}

/** The address of the league at a daily dilemma of yesterday, or at the week that has just closed. */
function placePath(
  leagueId: string,
  place: { readonly yesterday: LeagueAmbienceDto } | { readonly lastWeek: true },
): string {
  return 'yesterday' in place
    ? `${leaguePath(leagueId, place.yesterday)}&day=yesterday`
    : `${leaguePath(leagueId)}?week=last`;
}

/**
 * What the history keeps of a step of the league: whether its home opened it, so going back to it
 * goes back in the history, and whether it predicts who came in after the member answered.
 */
interface StepState {
  readonly fromHome: boolean;
  readonly predicting: boolean;
}

function stepStateOf(location: Location): StepState {
  const state = location.state as Partial<StepState> | null;
  return { fromHome: state?.fromHome === true, predicting: state?.predicting === true };
}

/** What a member sees of the league, from its home to each daily dilemma and its week. */
function MemberLeague({
  league,
  onChange,
  onHome,
}: {
  readonly league: LeagueDto;
  readonly onChange: () => Promise<void>;
  readonly onHome: () => void;
}) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const [search] = useSearchParams();
  const lastWeek = search.get('week') === 'last';
  const step = stepOf(league, {
    dilemma: chosenOf(search.get('dilemma')),
    yesterday: search.get('day') === 'yesterday',
  });
  const [membersOpen, setMembersOpen] = useState(false);
  const [changingProfile, setChangingProfile] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [takingOut, setTakingOut] = useState<LeagueDto['members'][number]>();
  const [attempt, setAttempt] = useState(0);
  const [reporting, setReporting] = useState(false);
  // Reported from this screen: sent shows it in the menu at once, taken thanks for it.
  const [reportsSent, setReportsSent] = useState<readonly LeagueAmbienceDto[]>([]);
  const [reportedHere, setReportedHere] = useState<readonly LeagueAmbienceDto[]>([]);
  // What the server did not take, said over the screen until the member closes it.
  const [failed, setFailed] = useState(false);
  const failing = () => setFailed(true);
  // Just created, its invitation copied instead of shared: said once, then gone from the history.
  const location = useLocation();
  const navigate = useNavigate();
  const { fromHome, predicting } = stepStateOf(location);
  const justCopied = (location.state as { readonly copied?: unknown } | null)?.copied === true;
  const [copied, setCopied] = useState(justCopied);
  const forgetCopied = useCallback(() => setCopied(false), []);
  useEffect(() => {
    if (justCopied) void navigate(location, { replace: true, state: null });
  }, [justCopied, navigate, location]);
  const held = useRef<AnswerDraft>(undefined);
  // The answer the server did not take, which the dilemma opens with again.
  const [kept, setKept] = useState<
    Pick<AnswerDraft, 'vote' | 'votePredictions'> & { ambience: string }
  >();
  const notices = useBrowserNotices();
  // The first vote of the day, here too, offers the daily reminder where the browser can take it.
  const [offeringReminder, setOfferingReminder] = useState(false);
  // Just answered without a prediction of the world: it is offered, for the world ranking.
  const [worldOffer, setWorldOffer] = useState<{
    readonly ambience: LeagueAmbienceDto;
    readonly vote: string;
  }>();
  const founder = league.founderId === league.youId;
  const you = league.members.find(({ memberId }) => memberId === league.youId);
  // The daily dilemma of today on screen: to play, or in its reveal.
  const shown = step.kind === 'home' || lastWeek ? undefined : step.today;
  // Who «Avisar a la liga» names: of the daily dilemma on screen or, on the home, of the first one
  // somebody is still to answer.
  const toTell =
    step.kind === 'home'
      ? league.today.find(({ missing, reveal }) => missing.length > 0 && !reveal?.final)
      : shown && !shown.reveal?.final && shown.missing.length > 0
        ? shown
        : undefined;
  const link = new URL(leaguePath(league.leagueId), window.location.origin).toString();

  /** Back to the home of the league: back in the history if it opened the step, else in its place. */
  const toLeague = () => {
    if (fromHome) void navigate(-1);
    else void navigate(leaguePath(league.leagueId), { replace: true });
  };
  const open = (ambience: LeagueAmbienceDto, destination: LeagueDestination) =>
    void navigate(
      destination === 'yesterday'
        ? placePath(league.leagueId, { yesterday: ambience })
        : leaguePath(league.leagueId, ambience),
      { state: { fromHome: true, predicting: destination === 'predict' } satisfies StepState },
    );
  const setPredicting = (predicting: boolean) =>
    void navigate(location, {
      replace: true,
      state: { fromHome, predicting } satisfies StepState,
    });

  const tell = async (today: Today): Promise<Shared> => {
    const missingNames = today.missing.flatMap(
      (memberId) => league.members.find((member) => member.memberId === memberId)?.nickname ?? [],
    );
    const shared = await shareWithLink(
      t('league.tell', {
        names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(missingNames),
        count: missingNames.length,
        name: league.name,
      }),
      link,
    );
    if (wasShared(shared)) void api.remindLeague(league.leagueId).catch(() => undefined);
    return shared;
  };
  const shareLink = (): Promise<Shared> =>
    shareWithLink(t('league.share', { name: league.name }), link);
  const successor = league.members.find(({ memberId }) => memberId !== league.youId);
  const report = (reason: ReportReasonDto, comment: string) => {
    if (!shown) return;
    setReporting(false);
    const { ambience } = shown;
    setReportsSent((ambiences) => [...ambiences, ambience]);
    void api
      .reportLeagueDilemma(league.leagueId, {
        ambience,
        reason,
        ...(comment.trim() && { comment: comment.trim() }),
        language: shown.reading.language,
      })
      .then(
        () => setReportedHere((ambiences) => [...ambiences, ambience]),
        () => {
          setReportsSent((ambiences) => ambiences.filter((sent) => sent !== ambience));
          failing();
        },
      )
      .finally(() => onChange());
  };

  const rest = () => {
    setLeaving(false);
    void api
      .restInLeague(league.leagueId)
      .then(
        // The home of the league is where it says that the member rests.
        () => step.kind !== 'home' && toLeague(),
        failing,
      )
      .finally(() => onChange());
  };
  // With nobody else in it, leaving the league deletes it.
  const alone = successor === undefined;

  const menu = (
    <LeagueMenu
      league={league}
      onTell={toTell && (() => tell(toTell))}
      onShareLink={shareLink}
      report={
        shown
          ? {
              reported: shown.reported || reportsSent.includes(shown.ambience),
              onReport: () => setReporting(true),
            }
          : undefined
      }
      onRest={you?.resting ? undefined : rest}
      onLeave={() => setLeaving(true)}
      away={step.kind === 'home' ? undefined : { onLeague: toLeague, onHome }}
    />
  );

  const sheets = (
    <>
      {offeringReminder && <DailyReminderOffer onClose={() => setOfferingReminder(false)} />}
      <ReportSheet
        target={{ kind: 'dilemma' }}
        open={reporting}
        onOpenChange={setReporting}
        onSend={report}
        note={t('league.reportNote')}
      />
      {failed && <FailedNotice onDismiss={() => setFailed(false)} />}
      {copied && <MomentToast text={t('gameMenu.copied')} onDone={forgetCopied} />}
      {shown && reportedHere.includes(shown.ambience) && (
        <GameToast>
          <p className={toast.thanks}>
            <span className={toast.thanksIcon}>
              <Icon name="checkCircle" size={20} />
            </span>
            <span>
              <strong className={toast.signal}>{t('reportSent.thanks')}</strong>
            </span>
          </p>
        </GameToast>
      )}
      <MembersSheet
        league={league}
        open={membersOpen}
        onOpenChange={setMembersOpen}
        onChangeProfile={() => setChangingProfile(true)}
        manage={
          founder
            ? {
                onTakeOut: setTakingOut,
                onBringBack: (memberId) =>
                  void api
                    .bringBackToLeague(league.leagueId, memberId)
                    .catch(failing)
                    .finally(() => onChange()),
              }
            : undefined
        }
      />
      {changingProfile && you && (
        <ProfileSheet
          current={you}
          others={{
            league: [...league.members, ...league.takenOut]
              .filter(({ memberId }) => memberId !== league.youId)
              .map(({ nickname }) => nickname),
          }}
          onSave={({ nickname, avatar }) =>
            api.changeLeagueProfile(league.leagueId, nickname, avatar).then(
              () => {
                void onChange();
                return true;
              },
              (error: unknown) => {
                if (error instanceof RoomApiError && error.code === 'nickname-in-the-league') {
                  return false;
                }
                failing();
                return true;
              },
            )
          }
          onClose={() => setChangingProfile(false)}
        />
      )}
      <ConfirmDialog
        open={takingOut !== undefined}
        onOpenChange={(open) => !open && setTakingOut(undefined)}
        title={t('league.takeOut.title', { nickname: takingOut?.nickname })}
        text={t('league.takeOut.body')}
        avatar={takingOut?.avatar}
        confirm={t('league.takeOut.confirm', { nickname: takingOut?.nickname })}
        cancel={t('league.takeOut.cancel')}
        onConfirm={() => {
          if (!takingOut) return;
          setTakingOut(undefined);
          void api
            .takeOutOfLeague(league.leagueId, takingOut.memberId)
            .catch(failing)
            .finally(() => onChange());
        }}
      />
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title={t(alone ? 'league.delete.title' : 'league.leave.title', { name: league.name })}
        text={
          alone
            ? t('league.delete.body')
            : [
                t('league.leave.body'),
                ...(founder ? [t('league.leave.successor', { nickname: successor.nickname })] : []),
                ...(you?.resting ? [] : [t('league.leave.rest')]),
              ]
        }
        confirm={t(alone ? 'league.menu.delete' : 'league.leave.confirm')}
        cancel={t('league.leave.cancel')}
        backFirst
        instead={
          alone || you?.resting ? undefined : { label: t('league.menu.rest'), onClick: rest }
        }
        onConfirm={() => {
          setLeaving(false);
          void api.leaveLeague(league.leagueId).then(onHome, () => {
            failing();
            onChange();
          });
        }}
      />
    </>
  );

  if (lastWeek) {
    return (
      <>
        <LeagueWeek league={league} onClose={toLeague} />
        {sheets}
      </>
    );
  }

  const offeredToday =
    worldOffer && step.kind !== 'home' && step.today?.ambience === worldOffer.ambience
      ? step.today
      : undefined;
  if (worldOffer && offeredToday) {
    return (
      <>
        <LeagueWorldPrediction
          league={league}
          today={offeredToday}
          vote={worldOffer.vote}
          menu={menu}
          onDone={() => setWorldOffer(undefined)}
        />
        {sheets}
      </>
    );
  }

  if (step.kind === 'home') {
    return (
      <>
        <LeagueHome
          league={league}
          menu={menu}
          onHome={onHome}
          onMembers={() => setMembersOpen(true)}
          onOpen={open}
          onTell={tell}
          onLastWeek={() =>
            void navigate(placePath(league.leagueId, { lastWeek: true }), {
              state: { fromHome: true, predicting: false } satisfies StepState,
            })
          }
        />
        {sheets}
      </>
    );
  }

  if (step.kind === 'play') {
    const { today } = step;
    const given = today.yourVoteOfTheDay;
    // An answer kept from the other daily dilemma is not of this one.
    const keptHere = kept?.ambience === today.ambience ? kept : undefined;
    return (
      <>
        <DilemmaScreen
          key={`${attempt}-${today.ambience}`}
          game={leaguePlayOf(league, today, undefined, keptHere)}
          atPredictions={keptHere !== undefined}
          label={t('league.play.label', { name: league.name })}
          menu={menu}
          privacy={t('league.play.privacy')}
          givenVote={given ? { vote: given, note: t('league.play.voteOfTheDay') } : undefined}
          onAnswer={(answer) => {
            held.current = answer;
          }}
          onDone={() => {
            const answer = held.current;
            if (!answer) return;
            void api
              .answerLeagueDay(league.leagueId, {
                ambience: today.ambience,
                optionId: given ? null : (answer.vote ?? null),
                // Whoever left the league while the member predicted is no longer to predict.
                votePredictions: predictionsAbout(
                  answer.votePredictions ?? [],
                  toPredictOf(league, today),
                ),
                timeZone: deviceTimeZone(),
                language: deviceLanguage(i18n),
              })
              .then(
                async ({ offerReminder }) => {
                  setKept(undefined);
                  setOfferingReminder(offerReminder && notices.here() !== 'unavailable');
                  // Before the league moves on, so the reveal does not show first and then give way.
                  const vote = given ?? answer.vote;
                  const offered =
                    vote !== undefined &&
                    vote !== null &&
                    (await api
                      .worldPredictionOffered(today.day, today.ambience)
                      .catch(() => false));
                  if (offered) setWorldOffer({ ambience: today.ambience, vote });
                  return onChange();
                },
                async (error: unknown) => {
                  // The league as it is now first, so the answer comes back asking only for what
                  // is missing: whoever joined meanwhile, and nobody who left.
                  setKept({
                    ambience: today.ambience,
                    vote: answer.vote,
                    votePredictions: answer.votePredictions,
                  });
                  await onChange();
                  setAttempt((count) => count + 1);
                  if (!leagueChanged(error)) failing();
                },
              );
          }}
        />
        {sheets}
      </>
    );
  }

  // Predicting who came in after the member answered, while the day is open.
  const predictingToday =
    step.kind === 'reveal' && predicting && !step.reveal.final && step.today?.toPredict.length
      ? step.today
      : undefined;
  const yourAnswer = predictingToday?.yourAnswer;
  if (predictingToday && yourAnswer) {
    const today = predictingToday;
    const { vote } = yourAnswer;
    const newcomers = today.toPredict.flatMap(
      (memberId) => league.members.find((member) => member.memberId === memberId) ?? [],
    );
    const names = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
      newcomers.map(({ nickname }) => nickname),
    );
    const count = newcomers.length;
    // Nobody of them has answered: there is no vote to see yet, only points to come.
    const toAnswer = answeredAmong(today, today.toPredict) === 'none';
    return (
      <>
        <DilemmaScreen
          key={`${attempt}-${today.ambience}-predict`}
          game={leaguePlayOf(league, today, today.toPredict)}
          label={t('league.play.label', { name: league.name })}
          menu={menu}
          givenVote={{ vote }}
          predictNote={t(toAnswer ? 'league.newcomers.noteToAnswer' : 'league.newcomers.note', {
            names,
            count,
          })}
          predictQuestion={t(
            toAnswer ? 'league.newcomers.questionToAnswer' : 'league.newcomers.question',
            { names, count },
          )}
          nextLabel={toAnswer ? undefined : t('league.newcomers.see', { count })}
          predictBack={{
            label: t('league.newcomers.back'),
            onClick: () => setPredicting(false),
          }}
          onAnswer={(answer) => {
            held.current = answer;
          }}
          onDone={() => {
            const answer = held.current;
            if (!answer?.votePredictions?.length) {
              setPredicting(false);
              return;
            }
            void api
              .predictLeagueDay(league.leagueId, {
                day: today.day,
                ambience: today.ambience,
                votePredictions: predictionsAbout(answer.votePredictions, today.toPredict),
              })
              .then(
                () => setPredicting(false),
                () => setAttempt((count) => count + 1),
              )
              .finally(() => onChange());
          }}
        />
        {sheets}
      </>
    );
  }

  const { reveal } = step;
  const next = step.today && nextOf(league, step.today);
  return (
    <>
      <LeagueReveal
        league={league}
        reveal={reveal}
        today={step.today}
        menu={menu}
        onBack={toLeague}
        nextLabel={next ? t(`league.reveal.answerNext.${next}`) : t('league.back')}
        onNext={() => {
          if (!next) {
            toLeague();
            return;
          }
          void navigate(leaguePath(league.leagueId, next), {
            replace: true,
            state: { fromHome, predicting: false } satisfies StepState,
          });
        }}
        onLike={(liked) =>
          // The league is read again either way, so the like it shows is the one kept.
          api
            .likeLeagueDilemma(league.leagueId, {
              day: reveal.day,
              ambience: reveal.ambience,
              liked,
            })
            .finally(() => {
              void onChange();
            })
        }
        onPredict={() => setPredicting(true)}
        onTell={tell}
      />
      {sheets}
    </>
  );
}
