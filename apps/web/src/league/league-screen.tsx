import type {
  LeagueAmbienceDto,
  LeagueDto,
  LeaguePreviewDto,
  ReportReasonDto,
} from '@thelever-app/protocol';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';
import { FailedNotice } from '../components/failed-notice.tsx';
import { Icon } from '../components/icon.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import { ScreenNote } from '../components/screen-note.tsx';
import { SelfPlayerIdProvider } from '../components/self-player.tsx';
import { leaguePath } from '../daily/daily-paths.ts';
import type { Shared } from '../game/game-menu.tsx';
import { GameToast } from '../game/game-toast.tsx';
import { MomentToast } from '../game/report-thanks.tsx';
import { ReportSheet } from '../game/report-sheet.tsx';
import toast from '../screens/dilemma-screen.module.css';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useGoHome } from '../navigation/app-history.ts';
import type { AnswerDraft } from '../room/room-provider.tsx';
import { type RoomApi, RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { DilemmaScreen } from '../screens/dilemma-screen.tsx';
import screen from '../screens/screen.module.css';
import { shareWithLink } from '../sent-game/share-sent-game.ts';
import { JoinLeague, type LeagueRefusal, LeagueRefused } from './join-league.tsx';
import styles from './league.module.css';
import { LeagueMenu, MembersSheet } from './league-menu.tsx';
import { LeagueReveal } from './league-reveal.tsx';
import { leaguePlayOf, stepOf, tabsOf } from './league-view.ts';
import { LeagueWeek } from './league-week.tsx';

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
 * /league/:leagueId: the link of a league. Whoever is not in it sees it and joins; a member plays
 * the day, sees its reveal and the week, and from the menu tells the league who is missing, shares
 * its link, leaves it and, if they manage it, takes members out and brings them back.
 */
export function LeagueScreen() {
  const { leagueId = '' } = useParams();
  const [search] = useSearchParams();
  const dilemma = chosenOf(search.get('dilemma'));
  const api = useRoomApi();
  const { t, i18n } = useTranslation();
  const language = deviceLanguage(i18n);
  const goHome = useGoHome();
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });

  const load = useCallback(
    () => loadedOf(api, leagueId, language).then(setLoaded),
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
          onJoined={() => void load()}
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
            dilemma={dilemma}
            onChange={() => load()}
            onHome={goHome}
          />
        </SelfPlayerIdProvider>
      );
  }
}

/** How often an open league is read again, while it is on screen: the reveal fills in meanwhile. */
const REFRESH_MS = 30_000;

/** The daily dilemma the home opens the league on, if any. */
function chosenOf(dilemma: string | null): LeagueAmbienceDto | undefined {
  return dilemma === 'classic' || dilemma === 'spicy' ? dilemma : undefined;
}

/** What a member sees of the league, from the days of the league to its week. */
function MemberLeague({
  league,
  dilemma,
  onChange,
  onHome,
}: {
  readonly league: LeagueDto;
  /** The daily dilemma the home opened it on. */
  readonly dilemma: LeagueAmbienceDto | undefined;
  readonly onChange: () => Promise<void>;
  readonly onHome: () => void;
}) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const [view, setView] = useState<'day' | 'week'>('day');
  const [previousSeen, setPreviousSeen] = useState(false);
  const [chosen, setChosen] = useState(dilemma);
  const [predicting, setPredicting] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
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
  const justCopied = (location.state as { readonly copied?: unknown } | null)?.copied === true;
  const [copied, setCopied] = useState(justCopied);
  const forgetCopied = useCallback(() => setCopied(false), []);
  useEffect(() => {
    if (justCopied) void navigate(location, { replace: true, state: null });
  }, [justCopied, navigate, location]);
  const held = useRef<AnswerDraft>(undefined);
  const founder = league.founderId === league.youId;
  const step = stepOf(league, previousSeen, chosen);
  // The daily dilemma of today on screen: to play, or in its reveal.
  const shown = step.kind === 'none' ? undefined : step.today;
  const link = new URL(leaguePath(league.leagueId), window.location.origin).toString();
  const missingNames = (shown?.missing ?? []).flatMap(
    (memberId) => league.members.find((member) => member.memberId === memberId)?.nickname ?? [],
  );
  const open = shown !== undefined && !shown.reveal?.final;

  const tell = async (): Promise<Shared> => {
    const shared = await shareWithLink(
      t('league.tell', {
        names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(missingNames),
        count: missingNames.length,
        name: league.name,
      }),
      link,
    );
    if (shared !== 'refused') void api.remindLeague(league.leagueId).catch(() => undefined);
    return shared;
  };
  const shareLink = (): Promise<Shared> =>
    shareWithLink(t('league.share', { name: league.name }), link);
  const successor = league.members.find(({ memberId }) => memberId !== league.youId);
  const todayOnScreen = shown !== undefined && view === 'day';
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

  const menu = (
    <LeagueMenu
      league={league}
      onMembers={founder ? () => setMembersOpen(true) : undefined}
      onTell={open && missingNames.length > 0 ? tell : undefined}
      onShareLink={shareLink}
      report={
        todayOnScreen
          ? {
              reported: shown.reported || reportsSent.includes(shown.ambience),
              onReport: () => setReporting(true),
            }
          : undefined
      }
      onWeek={() => setView('week')}
      onLeave={() => setLeaving(true)}
      onHome={onHome}
    />
  );

  const sheets = (
    <>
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
      {founder && (
        <MembersSheet
          league={league}
          open={membersOpen}
          onOpenChange={setMembersOpen}
          onTakeOut={setTakingOut}
          onBringBack={(memberId) =>
            void api
              .bringBackToLeague(league.leagueId, memberId)
              .catch(failing)
              .finally(() => onChange())
          }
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
        title={t('league.leave.title', { name: league.name })}
        text={[
          t('league.leave.body'),
          ...(founder && successor
            ? [t('league.leave.successor', { nickname: successor.nickname })]
            : []),
        ]}
        confirm={t('league.leave.confirm')}
        cancel={t('league.leave.cancel')}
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

  if (view === 'week') {
    return (
      <>
        <LeagueWeek league={league} menu={menu} onClose={() => setView('day')} />
        {sheets}
      </>
    );
  }

  if (step.kind === 'play') {
    const { today } = step;
    const given = today.yourVoteOfTheDay;
    return (
      <>
        <DilemmaScreen
          key={`${attempt}-${today.ambience}`}
          game={leaguePlayOf(league, today)}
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
            setChosen(today.ambience);
            void api
              .answerLeagueDay(league.leagueId, {
                ambience: today.ambience,
                optionId: given ? null : (answer.vote ?? null),
                votePredictions: [...(answer.votePredictions ?? [])],
              })
              .catch(() => setAttempt((count) => count + 1))
              .finally(() => onChange());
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
    return (
      <>
        <DilemmaScreen
          key={`${attempt}-${today.ambience}-predict`}
          game={leaguePlayOf(league, today, today.toPredict)}
          label={t('league.play.label', { name: league.name })}
          menu={menu}
          givenVote={{ vote }}
          predictNote={t('league.newcomers.note', { names, count })}
          predictQuestion={t('league.newcomers.question', { names, count })}
          nextLabel={t('league.newcomers.see', { count })}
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
                votePredictions: [...answer.votePredictions],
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

  if (step.kind === 'reveal') {
    const toToday = step.today === undefined && league.today.some(({ yourAnswer }) => !yourAnswer);
    const { reveal } = step;
    return (
      <>
        <LeagueReveal
          league={league}
          reveal={reveal}
          today={step.today}
          tabs={tabsOf(league, step)}
          onTab={setChosen}
          menu={menu}
          nextLabel={toToday ? t('league.reveal.playToday') : t('league.week.see')}
          onNext={() => {
            if (!toToday) {
              setView('week');
              return;
            }
            setPreviousSeen(true);
            setChosen(undefined);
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

  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <ScreenHeader back={onHome} backLabel={t('home.back')} title={league.name} end={menu} />
      <main tabIndex={0}>
        <ScreenNote role="status">{t('daily.none')}</ScreenNote>
      </main>
      <footer className={styles.footer}>
        <button type="button" className={styles.secondary} onClick={() => setView('week')}>
          <Icon name="leaderboard" size={20} />
          {t('league.week.see')}
        </button>
      </footer>
      {sheets}
    </div>
  );
}
