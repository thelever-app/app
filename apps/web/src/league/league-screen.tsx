import type { LeagueDto, LeaguePreviewDto, ReportReasonDto } from '@thelever-app/protocol';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { SelfPlayerIdProvider } from '../components/self-player.tsx';
import { leaguePath } from '../daily/daily-paths.ts';
import styles from '../daily/daily.module.css';
import type { Shared } from '../game/game-menu.tsx';
import { GameToast } from '../game/game-toast.tsx';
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
import { ConfirmDialog, LeagueMenu, MembersSheet } from './league-menu.tsx';
import { LeagueReveal } from './league-reveal.tsx';
import { leaguePlayOf, stepOf, type Today } from './league-view.ts';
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
  const api = useRoomApi();
  const { i18n } = useTranslation();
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
    return () => {
      active = false;
    };
  }, [api, leagueId, language]);

  switch (loaded.status) {
    case 'loading':
      return <div className={screen.screen} aria-busy="true" />;
    case 'failed':
      return (
        <div className={screen.screen}>
          <main className={styles.main}>
            <p className={styles.alert} role="alert">
              <FailedLine />
            </p>
          </main>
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
            key={loaded.league.today?.day ?? 'none'}
            league={loaded.league}
            onChange={() => load()}
            onHome={goHome}
          />
        </SelfPlayerIdProvider>
      );
  }
}

function FailedLine() {
  const { t } = useTranslation();
  return <>{t('roomErrors.unknown')}</>;
}

/** What a member sees of the league, from the day of the league to its week. */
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
  const [view, setView] = useState<'day' | 'week'>('day');
  const [previousSeen, setPreviousSeen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [takingOut, setTakingOut] = useState<LeagueDto['members'][number]>();
  const [attempt, setAttempt] = useState(0);
  const [reporting, setReporting] = useState(false);
  const [reportedHere, setReportedHere] = useState(false);
  const held = useRef<AnswerDraft>(undefined);
  const founder = league.founderId === league.youId;
  const step = stepOf(league, previousSeen);
  const link = new URL(leaguePath(league.leagueId), window.location.origin).toString();
  const missingNames = (league.today?.missing ?? []).flatMap(
    (memberId) => league.members.find((member) => member.memberId === memberId)?.nickname ?? [],
  );
  const closed = league.today === null || league.today.reveal !== null;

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
  const { today } = league;
  // The dilemma on screen is today’s: to play, answered, or in its own reveal.
  const todayOnScreen =
    today !== null &&
    view === 'day' &&
    (step.kind === 'play' ||
      step.kind === 'answered' ||
      (step.kind === 'reveal' && step.reveal === today.reveal));
  const report = (reason: ReportReasonDto, comment: string) => {
    if (!today) return;
    setReporting(false);
    setReportedHere(true);
    void api
      .reportLeagueDilemma(league.leagueId, {
        reason,
        ...(comment.trim() && { comment: comment.trim() }),
        language: today.reading.language,
      })
      .catch(() => undefined)
      .finally(() => onChange());
  };

  const menu = (
    <LeagueMenu
      league={league}
      onMembers={founder ? () => setMembersOpen(true) : undefined}
      onTell={!closed && missingNames.length > 0 ? tell : undefined}
      onShareLink={shareLink}
      report={
        todayOnScreen
          ? { reported: today.reported || reportedHere, onReport: () => setReporting(true) }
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
      {reportedHere && (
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
            void api.bringBackToLeague(league.leagueId, memberId).finally(() => onChange())
          }
        />
      )}
      <ConfirmDialog
        open={takingOut !== undefined}
        onOpenChange={(open) => !open && setTakingOut(undefined)}
        title={t('league.takeOut.title', { nickname: takingOut?.nickname })}
        body={[t('league.takeOut.body')]}
        confirmLabel={t('league.takeOut.confirm', { nickname: takingOut?.nickname })}
        cancelLabel={t('league.takeOut.cancel')}
        onConfirm={() => {
          if (!takingOut) return;
          void api.takeOutOfLeague(league.leagueId, takingOut.memberId).finally(() => onChange());
        }}
      />
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title={t('league.leave.title', { name: league.name })}
        body={[
          t('league.leave.body'),
          ...(founder && successor
            ? [t('league.leave.successor', { nickname: successor.nickname })]
            : []),
        ]}
        confirmLabel={t('league.leave.confirm')}
        cancelLabel={t('league.leave.cancel')}
        onConfirm={() => void api.leaveLeague(league.leagueId).then(onHome, () => onChange())}
      />
    </>
  );

  if (view === 'week') {
    return (
      <div className={screen.screen}>
        <LeagueHeader
          league={league}
          label={t('league.week.title')}
          menu={menu}
          onClose={() => setView('day')}
        />
        <LeagueWeek league={league} />
        <footer className={styles.footer}>
          <button type="button" className={styles.secondary} onClick={() => setView('day')}>
            {t('league.week.close')}
          </button>
        </footer>
        {sheets}
      </div>
    );
  }

  if (step.kind === 'play') {
    const { today } = step;
    const given = today.yourVoteOfTheDay;
    return (
      <>
        <DilemmaScreen
          key={attempt}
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
            void api
              .answerLeagueDay(league.leagueId, {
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

  if (step.kind === 'reveal') {
    const toToday =
      step.reveal === league.previous && league.today !== null && !league.today.yourAnswer;
    return (
      <>
        <LeagueReveal
          league={league}
          reveal={step.reveal}
          menu={menu}
          nextLabel={toToday ? t('league.reveal.playToday') : t('league.week.see')}
          onNext={() => (toToday ? setPreviousSeen(true) : setView('week'))}
          onLike={(liked) =>
            // The league is read again either way, so the like it shows is the one kept.
            api.likeLeagueDilemma(league.leagueId, { day: step.reveal.day, liked }).finally(() => {
              onChange();
            })
          }
        />
        {sheets}
      </>
    );
  }

  return (
    <div className={screen.screen}>
      <LeagueHeader league={league} label={league.name} menu={menu} onClose={onHome} />
      {step.kind === 'answered' && <Answered league={league} today={step.today} />}
      {step.kind === 'none' && (
        <main className={styles.main}>
          <p className={styles.note} role="status">
            {t('daily.none')}
          </p>
        </main>
      )}
      <footer className={styles.footer}>
        {step.kind === 'answered' && !closed && missingNames.length > 0 && (
          <TellButton tell={tell} />
        )}
        <button type="button" className={styles.secondary} onClick={() => setView('week')}>
          <Icon name="leaderboard" size={20} />
          {t('league.week.see')}
        </button>
      </footer>
      {sheets}
    </div>
  );
}

function LeagueHeader({
  league,
  label,
  menu,
  onClose,
}: {
  readonly league: LeagueDto;
  readonly label: string;
  readonly menu: ReactNode;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <header className={styles.header} data-league={league.name}>
      <button
        type="button"
        className={styles.iconButton}
        aria-label={t('home.back')}
        onClick={onClose}
      >
        <Icon name="close" />
      </button>
      <span className={styles.headerTitle}>{label}</span>
      {menu}
    </header>
  );
}

/** «Has respondido»: when the reveal comes, and who is still missing today. */
function Answered({ league, today }: { readonly league: LeagueDto; readonly today: Today }) {
  const { t } = useTranslation();
  const missing = today.missing.flatMap(
    (memberId) => league.members.find((member) => member.memberId === memberId) ?? [],
  );
  return (
    <main className={styles.main} data-testid="league-answered" data-day={today.day}>
      <h1 className={styles.heading}>
        <Icon name="check" /> {t('league.answered.title')}
      </h1>
      <p className={styles.note}>{t('league.answered.when')}</p>
      {missing.length > 0 && (
        <section className={styles.card}>
          <p className={styles.label}>{t('league.answered.missing')}</p>
          <ul className={styles.members} data-testid="league-missing">
            {missing.map((member) => (
              <li key={member.memberId} className={styles.member} data-member={member.nickname}>
                <Avatar avatar={member.avatar} size="xs" />
                <span className={styles.memberName}>{member.nickname}</span>
              </li>
            ))}
          </ul>
          <p className={styles.note}>{t('league.answered.inactive')}</p>
        </section>
      )}
    </main>
  );
}

/** «Avisar a la liga»: the share sheet with who is missing and the link. */
function TellButton({ tell }: { readonly tell: () => Promise<Shared> }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={styles.primary}
      onClick={() => void tell().then((shared) => setCopied(shared === 'copied'))}
    >
      <Icon name="iosShare" size={20} />
      {copied ? t('gameMenu.copied') : t('league.menu.tell')}
    </button>
  );
}
