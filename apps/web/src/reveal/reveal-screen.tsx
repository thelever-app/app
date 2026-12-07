import type {
  GameStateDto,
  NicknameReportReasonDto,
  ReportReasonDto,
} from '@thelever-app/protocol';
import { type CSSProperties, type ReactNode, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { GroupProgressSheet } from '../components/group-progress-sheet.tsx';
import { MoveOnButton } from '../components/move-on-button.tsx';
import { Icon } from '../components/icon.tsx';
import { isAnonymous, usePlayerName } from '../components/players.ts';
import { DilemmaText, personInTheGapOf } from '../game/dilemma-text.tsx';
import { GameMenu, type Shared } from '../game/game-menu.tsx';
import { inRoom, type PlayState } from '../game/play-state.ts';
import { PlayerMenuSheet } from '../game/player-menu-sheet.tsx';
import { ReportSheet } from '../game/report-sheet.tsx';
import { ReportThanks } from '../game/report-thanks.tsx';
import { missedOf } from './missed.ts';
import {
  type ReactionTarget,
  type YourReactions,
  useOptimisticLike,
  useOptimisticReactions,
  withYourReaction,
} from './optimistic.ts';
import { ReactSheet } from './react-sheet.tsx';
import styles from './reveal-screen.module.css';

type Game = PlayState;
type Reveal = NonNullable<GameStateDto['reveal']>;
type Player = Game['players'][number];

/** How many players fit in the head of the reveal at 360 px; the rest are shown as +N. */
const VISIBLE_PLAYERS = 6;

interface RevealScreenProps {
  readonly game: Game;
  readonly reveal: Reveal;
  /**
   * The player is ready to move on to the next round, or from the last one to the game results;
   * none for who does not move on.
   */
  readonly onReady: (() => void) | undefined;
  /** Only for the host: takes everyone on without waiting for them to be ready. */
  readonly onMoveEveryoneOn: (() => void) | undefined;
  /** The last round, whose way on leads to the game results. */
  readonly isLast: boolean;
  /** In a room; a sent game is never left. */
  readonly onLeave?: (() => void) | undefined;
  /** In a sent game: back to the home, where it goes on. */
  readonly onHome?: (() => void) | undefined;
  /** In a room: its QR. */
  readonly onShowQr?: (() => void) | undefined;
  /** In a sent game: shares its link. */
  readonly onShareLink?: (() => Promise<Shared>) | undefined;
  /** Only for the host: restarts the game, once confirmed. */
  readonly onRestart?: (() => void) | undefined;
  /** «Buen dilema», resolved once the server answers. */
  readonly onLike: () => Promise<void>;
  /** Takes back «Buen dilema», resolved once the server answers. */
  readonly onUnlike: () => Promise<void>;
  /**
   * A reaction to the dilemma or to a vote, resolved once the server answers; a sent game has no
   * reactions, nobody would see them at the time.
   */
  readonly onReact?: ((target: ReactionTarget, emoji: string) => Promise<void>) | undefined;
  /** Reports the dilemma of the reveal to Moderation, once. */
  readonly onReport: (reason: ReportReasonDto, comment: string) => void;
  /** Reports the nickname of another player to Moderation, from the players of a room. */
  readonly onReportNickname?:
    ((playerId: string, reason: NicknameReportReasonDto, comment: string) => void) | undefined;
  /** Reviewing a sent game: every reveal and the results, to go straight to any of them. */
  readonly strip?: ReactNode;
  /** Reviewing a sent game: to the reveal before, or back to the end. */
  readonly onBack?: (() => void) | undefined;
  /** What the way on says, where it is not that of a room. */
  readonly nextLabel?: string | undefined;
  /** What the header says in place of the position of the dilemma: the reveal of a day of a league. */
  readonly label?: string | undefined;
  /** In a league: its own menu in place of that of a game. */
  readonly menu?: ReactNode;
  /** In a league: the daily dilemmas of the day, to go from one to the other. */
  readonly tabs?: ReactNode;
  /** In a league: what comes before the result, who came in and who is still to answer. */
  readonly before?: ReactNode;
  /** In a league: what follows the votes, who is still to predict and who guessed whom. */
  readonly after?: ReactNode;
  /** What the points of the player are said in: «por ahora» while the day of a league is open. */
  readonly pointsUnit?: string | undefined;
}

/** What reacting does where there are no reactions: nothing, which nothing on screen asks for. */
const NO_REACTIONS = () => Promise.resolve();

/** What the player is reporting from the reveal, if anything. */
type Reporting =
  | { readonly step: 'none' }
  | { readonly step: 'dilemma' }
  | { readonly step: 'menu' | 'nickname'; readonly player: Player };

/**
 * The reveal of the dilemma of the round: how many chose each option and, in a nominal room, what
 * each one voted, with how the predictions of the player went next to each vote; in an anonymous room, only the distribution, or that
 * there were too few votes to show it.
 */
export function RevealScreen({
  game,
  reveal,
  onReady,
  onMoveEveryoneOn,
  isLast,
  onLeave,
  onHome,
  onShowQr,
  onShareLink,
  onRestart,
  onLike,
  onUnlike,
  onReact,
  onReport,
  onReportNickname,
  strip,
  onBack,
  nextLabel,
  label,
  menu,
  tabs,
  before,
  after,
  pointsUnit,
}: RevealScreenProps) {
  const { t } = useTranslation();
  const nameOf = usePlayerName();
  const [isGroupOpen, setIsGroupOpen] = useState(false);
  const [reacting, setReacting] = useState<ReactionTarget | undefined>(undefined);
  const [reporting, setReporting] = useState<Reporting>({ step: 'none' });
  const [reportedHere, setReportedHere] = useState(false);
  const [thanked, setThanked] = useState(false);
  const hideThanks = useCallback(() => setThanked(false), []);
  const reported =
    reportedHere || game.reports.some(({ dilemmaId }) => dilemmaId === reveal.dilemmaId);
  const closeReport = () => setReporting({ step: 'none' });
  const [liked, toggleLike] = useOptimisticLike(reveal.youLiked, onLike, onUnlike);
  const [yours, react] = useOptimisticReactions(reveal.yourReactions, onReact ?? NO_REACTIONS);
  const room = inRoom(game) ? game : undefined;
  const dilemma = game.dilemmas.find(({ dilemmaId }) => dilemmaId === reveal.dilemmaId)!;
  const person = personInTheGapOf(game, reveal);
  const anonymous = isAnonymous(game);
  const playerOf = (playerId: string | null) =>
    game.players.find((player) => player.playerId === playerId);
  const adder = playerOf(reveal.chosenBy);
  const personPlayer = playerOf(reveal.personInTheGap);
  const aboutYou = reveal.personInTheGap === game.playerId;

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <div className={styles.top}>
          <p className={styles.position}>
            {label ??
              (!strip &&
                t('reveal.position', {
                  position: reveal.position + 1,
                  total: game.dilemmas.length,
                }))}
          </p>
          <button type="button" className={styles.like} aria-pressed={liked} onClick={toggleLike}>
            <Icon name={liked ? 'thumbUpFilled' : 'thumbUp'} size={20} />
            {t('reveal.like')}
          </button>
          {menu ?? (
            <GameMenu
              code={room?.code}
              onShowQr={onShowQr}
              onShareLink={onShareLink}
              onRestart={onRestart}
              reported={reported}
              onShowGroup={room && (() => setIsGroupOpen(true))}
              onReport={() => setReporting({ step: 'dilemma' })}
              onLeave={onLeave}
              onHome={onHome}
            />
          )}
        </div>
        {room && (
          <Players
            players={room.players}
            selfId={room.playerId}
            onOpen={(player) => setReporting({ step: 'menu', player })}
          />
        )}
        {tabs}
      </header>
      <main
        className={styles.main}
        data-variant={anonymous ? 'anonymous' : 'nominal'}
        aria-label={t('reveal.region')}
        // It scrolls between the header and the action: a keyboard must be able to reach it.
        tabIndex={0}
      >
        {strip}
        <h1 className={styles.text}>
          <DilemmaText text={dilemma.text} personInTheGap={person} />
        </h1>
        {adder && (
          <p className={styles.chips}>
            <span className={styles.chip}>
              <Avatar avatar={adder.avatar} size="xs" />
              {t('reveal.chosenBy', { name: adder.nickname })}
            </span>
          </p>
        )}
        {onReact && (
          <DilemmaReactions
            game={game}
            reactions={withYourReaction(
              reveal.dilemmaReactions,
              reveal.yourReactions.dilemma,
              yours.dilemma,
              game.playerId,
              anonymous,
            )}
            yours={yours.dilemma}
            onReact={() => setReacting({ kind: 'dilemma' })}
          />
        )}
        {personPlayer && (
          <AboutCard
            person={personPlayer}
            aboutYou={aboutYou}
            anonymous={anonymous}
            hits={reveal.personInTheGapHits}
            points={aboutYou && !anonymous ? reveal.yourPoints : null}
          />
        )}
        {before}
        {anonymous ? (
          <AnonymousResult
            reveal={reveal}
            dilemma={dilemma}
            person={person}
            note={room ? t('reveal.anonymousNote') : t('sentGame.anonymousNote')}
          />
        ) : (
          <NominalResult
            game={game}
            reveal={reveal}
            dilemma={dilemma}
            person={person}
            aboutYou={aboutYou}
            yours={yours}
            onReactTo={onReact && ((playerId) => setReacting({ kind: 'vote', playerId }))}
            pointsUnit={pointsUnit}
          />
        )}
        {after}
      </main>
      {onReady && (
        <footer className={styles.footer}>
          {onBack && (
            <button type="button" className={styles.back} onClick={onBack}>
              {t('results.back')}
            </button>
          )}
          <MoveOnButton
            game={game}
            label={nextLabel ?? (isLast ? t('reveal.toResults') : t('reveal.next'))}
            onReady={onReady}
            onMoveEveryoneOn={onMoveEveryoneOn}
          />
        </footer>
      )}
      {room && <GroupProgressSheet game={room} open={isGroupOpen} onOpenChange={setIsGroupOpen} />}
      <ReportSheet
        target={{ kind: 'dilemma' }}
        open={reporting.step === 'dilemma'}
        onOpenChange={(open) => !open && closeReport()}
        onSend={(reason, comment) => {
          onReport(reason, comment);
          setReportedHere(true);
          setThanked(true);
          closeReport();
        }}
      />
      {reporting.step === 'menu' && (
        <PlayerMenuSheet
          nickname={nameOf(reporting.player)}
          onReport={() => setReporting({ step: 'nickname', player: reporting.player })}
          onClose={closeReport}
        />
      )}
      {reporting.step === 'nickname' && onReportNickname && (
        <ReportSheet
          target={{ kind: 'nickname', nickname: nameOf(reporting.player) }}
          open
          onOpenChange={(open) => !open && closeReport()}
          onSend={(reason, comment) => {
            onReportNickname(reporting.player.playerId, reason, comment);
            setThanked(true);
            closeReport();
          }}
        />
      )}
      {thanked && <ReportThanks onDone={hideThanks} />}
      {reacting && (
        <ReactSheet
          open
          onOpenChange={(open) => {
            if (!open) setReacting(undefined);
          }}
          {...sheetTextsOf(reacting)}
          current={
            reacting.kind === 'dilemma'
              ? yours.dilemma
              : (yours.votes.find(({ aboutId }) => aboutId === reacting.playerId)?.emoji ?? null)
          }
          onReact={(emoji) => react(reacting, emoji)}
        />
      )}
    </div>
  );

  /** What the sheet says about what the player reacts to, and whether the others will see who. */
  function sheetTextsOf(target: ReactionTarget) {
    const privacy = anonymous ? t('react.anonymousPrivacy') : t('react.nominalPrivacy');
    if (target.kind === 'dilemma') {
      return {
        title: t('react.dilemmaTitle'),
        prompt: t('react.toDilemma'),
        notes: [privacy],
      };
    }
    const voter = playerOf(target.playerId);
    const vote = reveal.votes.find(({ playerId }) => playerId === target.playerId)?.vote;
    const option = dilemma.options.find(({ optionId }) => optionId === vote)?.text ?? '';
    const own = target.playerId === game.playerId;
    return {
      title: own
        ? t('react.ownVoteTitle', { option: option.replaceAll('{gap}', person ?? '') })
        : t('react.voteTitle', {
            name: voter ? nameOf(voter) : '',
            option: option.replaceAll('{gap}', person ?? ''),
          }),
      lead: voter && <Avatar avatar={voter.avatar} size="md" />,
      prompt: own ? t('react.toOwnVote') : t('react.toVote'),
      notes: [privacy],
    };
  }
}

/**
 * The reactions to the dilemma: each emoji with who reacted with it, or how many in an anonymous
 * room, and the way to react to it.
 */
function DilemmaReactions({
  game,
  reactions,
  yours,
  onReact,
}: {
  readonly game: Game;
  readonly reactions: Reveal['dilemmaReactions'];
  readonly yours: string | null;
  readonly onReact: () => void;
}) {
  const { t } = useTranslation();
  const nameOf = usePlayerName();
  return (
    <div className={styles.reactions}>
      {reactions.length > 0 && (
        <ul className={styles.reactionChips} aria-label={t('reveal.dilemmaReactions')}>
          {reactions.map(({ emoji, count, playerIds }) => {
            const reactors = playerIds.flatMap((playerId) =>
              game.players.filter((player) => player.playerId === playerId),
            );
            return (
              <li
                key={emoji}
                className={styles.reactionChip}
                data-yours={emoji === yours || undefined}
                data-emoji={emoji}
                aria-label={
                  reactors.length > 0
                    ? t('reveal.reactionBy', {
                        emoji,
                        names: reactors.map((player) => nameOf(player)).join(', '),
                      })
                    : t('reveal.reactionCount', { emoji, count })
                }
              >
                <span aria-hidden="true">{emoji}</span>
                {reactors.length > 0 ? (
                  <span aria-hidden="true" className={styles.reactors}>
                    {reactors.slice(0, 3).map((player) => (
                      <Avatar key={player.playerId} avatar={player.avatar} size="xs" />
                    ))}
                    {reactors.length > 3 && `+${reactors.length - 3}`}
                  </span>
                ) : (
                  <span aria-hidden="true" className={styles.reactionCount}>
                    {count}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" className={styles.reactButton} onClick={onReact}>
        <Icon name="addReaction" size={20} />
        {t('reveal.reactToDilemma')}
      </button>
    </div>
  );
}

/** Who is in the game, the player first, as on the strip of the decision. */
export function Players({
  players,
  selfId,
  onOpen,
}: {
  readonly players: readonly Player[];
  readonly selfId: string;
  /** Opens the menu of another player, to report their nickname; none where it cannot be done. */
  readonly onOpen?: (player: Player) => void;
}) {
  const { t } = useTranslation();
  const nameOf = usePlayerName();
  const inGame = [
    ...players.filter(({ left, playerId }) => !left && playerId === selfId),
    ...players.filter(({ left, playerId }) => !left && playerId !== selfId),
  ];
  const visible = inGame.slice(0, VISIBLE_PLAYERS);
  const hidden = inGame.length - visible.length;
  return (
    <div className={styles.players}>
      <ul className={styles.avatars}>
        {visible.map((player) => (
          <li key={player.playerId} title={nameOf(player)}>
            {onOpen && player.playerId !== selfId ? (
              <button
                type="button"
                className={styles.avatarButton}
                aria-label={t('playerMenu.open', { name: nameOf(player) })}
                onClick={() => onOpen(player)}
              >
                <Avatar avatar={player.avatar} size="xs" dimmed={!player.connected} />
              </button>
            ) : (
              <>
                <Avatar avatar={player.avatar} size="xs" dimmed={!player.connected} />
                <span className={styles.hidden}>{nameOf(player)}</span>
              </>
            )}
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <span className={styles.more}>{t('progressStrip.more', { count: hidden })}</span>
      )}
    </div>
  );
}

interface ResultProps {
  readonly game: Game;
  readonly reveal: Reveal;
  readonly dilemma: Game['dilemmas'][number];
  readonly person: string | undefined;
}

/**
 * Who the dilemma was about: they did not vote it, they predicted what the group would do with them.
 * In a nominal room everyone sees how many votes they guessed; in an anonymous one, their
 * prediction and points are theirs alone.
 */
function AboutCard({
  person,
  aboutYou,
  anonymous,
  hits,
  points,
}: {
  readonly person: Player;
  readonly aboutYou: boolean;
  readonly anonymous: boolean;
  readonly hits: Reveal['personInTheGapHits'];
  /** What the predictions of the person in the gap scored, for themselves alone. */
  readonly points: number | null;
}) {
  const { t } = useTranslation();
  const title = aboutYou
    ? t('reveal.aboutYouTitle')
    : t('reveal.aboutTitle', { name: person.nickname });
  const text = anonymous
    ? aboutYou
      ? t('reveal.aboutYouAnonymous')
      : t('reveal.aboutAnonymous')
    : aboutYou
      ? t('reveal.aboutYouNominal')
      : t('reveal.aboutNominal');
  return (
    <section className={styles.about} aria-label={title}>
      {anonymous ? (
        <span className={styles.aboutIcon}>
          <Icon name="personPin" size={24} />
        </span>
      ) : (
        <Avatar avatar={person.avatar} size="sm" />
      )}
      <div className={styles.aboutBody}>
        <p className={styles.aboutTitle}>{title}</p>
        <p className={styles.aboutText}>{text}</p>
      </div>
      {!anonymous && hits && (
        <p className={styles.aboutHits}>
          <span className={styles.aboutHitsCount}>
            {t('reveal.aboutHits', { right: hits.right, of: hits.of })}
          </span>
          <span className={styles.aboutHitsLabel}>
            {aboutYou ? t('reveal.aboutYouHitsLabel') : t('reveal.aboutHitsLabel')}
          </span>
          {points !== null && (
            <span className={styles.dilemmaPoints} data-testid="your-points">
              {t('reveal.dilemmaPoints', { count: points })}
            </span>
          )}
        </p>
      )}
    </section>
  );
}

/** How many hits a segment each fit in the summary; with more, a single bar. */
const MAX_SEGMENTS = 6;

/**
 * Each option of the dilemma with how many chose it, its letter and its colour by position: in the
 * order this player saw them when voting, or in the order of the catalog for an anonymous room.
 */
function optionsOf(
  { reveal, dilemma }: Pick<ResultProps, 'reveal' | 'dilemma'>,
  order: 'player' | 'catalog',
) {
  const counts = reveal.distribution ?? [];
  const total = counts.reduce((sum, { count }) => sum + count, 0);
  const ids =
    order === 'player'
      ? dilemma.options.map(({ optionId }) => optionId)
      : counts.map(({ optionId }) => optionId);
  const layout = ids.length === 2 ? 'pair' : 'list';
  return ids.map((optionId, index) => {
    const count = counts.find((option) => option.optionId === optionId)?.count ?? 0;
    return {
      optionId,
      count,
      letter: String.fromCharCode(65 + index),
      text: dilemma.options.find((option) => option.optionId === optionId)?.text ?? '',
      percent: `${total === 0 ? 0 : Math.round((count / total) * 100)}%`,
      color:
        layout === 'pair'
          ? `var(--color-option-${'ab'[index]})`
          : `var(--color-option-${index + 1})`,
    };
  });
}

/** The share of an option and, in an anonymous room, a mark at the share the player predicted. */
function Bar({
  percent,
  color,
  predicted,
}: {
  readonly percent: string;
  readonly color: string;
  readonly predicted?: string | undefined;
}) {
  const style = { '--share': percent, '--option': color } as CSSProperties;
  const bar = (
    <div aria-hidden="true" className={styles.track}>
      <div className={styles.bar} style={style} />
    </div>
  );
  if (predicted === undefined) return bar;
  return (
    <div className={styles.marked}>
      {bar}
      <span
        aria-hidden="true"
        className={styles.mark}
        style={{ '--predicted': predicted } as CSSProperties}
      />
    </div>
  );
}

/** How the predictions of the player went on those who voted: right ones, and who they missed. */
function HitsSummary({
  right,
  missed,
  points,
  unit,
}: {
  readonly right: number;
  readonly missed: readonly string[];
  /** What the right ones scored in this dilemma, for the player alone. */
  readonly points: number | null;
  readonly unit: string | undefined;
}) {
  const { t, i18n } = useTranslation();
  const count = right + missed.length;
  const all = missed.length === 0;
  const list = (names: readonly string[]) =>
    new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(names);
  const named = missedOf(missed);
  const text = all
    ? t('reveal.hitsCount', { right, count })
    : right === 0
      ? t('reveal.missedAll')
      : named.key === 'one'
        ? t('reveal.missedOne', { name: named.name })
        : named.key === 'some'
          ? t('reveal.missedSome', { names: list(named.names) })
          : named.key === 'many'
            ? t('reveal.missedMany', { names: named.names.join(', '), count: named.more })
            : '';
  const share = { '--share': `${count === 0 ? 0 : (right / count) * 100}%` } as CSSProperties;
  return (
    <section className={styles.summary} aria-label={t('reveal.yourHitsRegion')} data-all={all}>
      <div className={styles.summaryHead}>
        <Icon name={all ? 'checkCircle' : 'target'} size={32} />
        <div className={styles.summaryText}>
          <p className={styles.summaryTitle}>
            {all ? t('reveal.hitsAll') : t('reveal.hitsCount', { right, count })}
          </p>
          <p className={styles.summaryLine}>{text}</p>
        </div>
        {points !== null && (
          <span className={styles.summaryPoints} data-testid="your-points">
            <span className={styles.summaryPointsValue}>{points}</span>
            <span className={styles.summaryPointsUnit}>{unit ?? t('ranking.pointsUnit')}</span>
          </span>
        )}
      </div>
      {count <= MAX_SEGMENTS ? (
        <div aria-hidden="true" className={styles.segments}>
          {Array.from({ length: count }, (_, index) => (
            <span key={index} className={styles.segment} data-right={index < right || undefined} />
          ))}
        </div>
      ) : (
        <div aria-hidden="true" className={styles.progress}>
          <div className={styles.progressBar} style={share} />
        </div>
      )}
    </section>
  );
}

/** The person in the gap reads how many they guessed on the card about them, not in a summary. */
function NominalResult({
  game,
  reveal,
  dilemma,
  person,
  aboutYou,
  yours,
  onReactTo,
  pointsUnit,
}: ResultProps & {
  readonly aboutYou: boolean;
  readonly pointsUnit: string | undefined;
  /** The reactions of the player, as they see them now. */
  readonly yours: YourReactions;
  /** None where there are no reactions: the votes are only shown. */
  readonly onReactTo: ((playerId: string) => void) | undefined;
}) {
  const { t, i18n } = useTranslation();
  const nameOf = usePlayerName();
  const list = (names: readonly string[]) =>
    new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(names);
  const playerOf = (playerId: string) =>
    game.players.find((player) => player.playerId === playerId);
  const options = optionsOf({ reveal, dilemma }, 'player');
  const letterOf = (optionId: string) =>
    options.find((option) => option.optionId === optionId)?.letter ?? '';

  // What the player said of each one who voted; nobody predicts who did not vote.
  const voted = new Set(
    reveal.votes.flatMap(({ playerId, vote }) => (vote === null ? [] : playerId)),
  );
  const said = new Map(
    reveal.votePredictions
      .filter(({ playerId, aboutId }) => playerId === game.playerId && voted.has(aboutId))
      .map((prediction) => [prediction.aboutId, prediction]),
  );
  const missed = [...said.values()]
    .filter(({ right }) => !right)
    .flatMap(({ aboutId }) => playerOf(aboutId)?.nickname ?? []);
  const absent = reveal.votes.flatMap(({ playerId, vote }) =>
    vote === null ? (playerOf(playerId) ?? []) : [],
  );
  // The reactions to each vote, with that of the player as they see it now.
  const reactionsTo = (aboutId: string) => [
    ...reveal.voteReactions.filter(
      (reaction) => reaction.aboutId === aboutId && reaction.playerId !== game.playerId,
    ),
    ...yours.votes
      .filter((reaction) => reaction.aboutId === aboutId)
      .map(({ emoji }) => ({ playerId: game.playerId, aboutId, emoji })),
  ];

  return (
    <>
      {said.size > 0 && !aboutYou && (
        <HitsSummary
          right={said.size - missed.length}
          missed={missed}
          points={reveal.yourPoints}
          unit={pointsUnit}
        />
      )}
      <h2 className={styles.whoVoted}>{t('reveal.whoVoted')}</h2>
      {options.map((option) => {
        const voters = reveal.votes.flatMap(({ playerId, vote }) =>
          vote === option.optionId ? (playerOf(playerId) ?? []) : [],
        );
        const style = { '--option': option.color } as CSSProperties;
        return (
          <section key={option.optionId} className={styles.option}>
            <div className={styles.optionHead}>
              <span aria-hidden="true" className={styles.letter} style={style}>
                {option.letter}
              </span>
              <h3 className={styles.optionText}>
                <DilemmaText text={option.text} personInTheGap={person} />
              </h3>
              <span className={styles.optionCount}>
                {t('reveal.optionCount', { count: option.count, percent: option.percent })}
              </span>
            </div>
            <Bar percent={option.percent} color={option.color} />
            {voters.length === 0 ? (
              <p className={styles.nobody}>{t('reveal.nobodyChose')}</p>
            ) : (
              <ul className={styles.voters}>
                {voters.map((voter) => {
                  const prediction = said.get(voter.playerId);
                  const result =
                    voter.playerId === game.playerId
                      ? 'self'
                      : prediction === undefined
                        ? 'none'
                        : prediction.right
                          ? 'right'
                          : 'missed';
                  const letter = prediction ? letterOf(prediction.vote) : '';
                  const label =
                    result === 'right'
                      ? t('reveal.voterRight', { name: nameOf(voter) })
                      : result === 'missed'
                        ? t('reveal.voterMissed', { name: nameOf(voter), letter })
                        : nameOf(voter);
                  const reactions = reactionsTo(voter.playerId);
                  return (
                    <li
                      key={voter.playerId}
                      className={styles.voter}
                      data-testid="reveal-vote"
                      data-member={voter.nickname}
                      data-option={option.optionId}
                      data-result={result}
                      data-player-id={voter.playerId}
                      aria-label={label}
                    >
                      {onReactTo ? (
                        <button
                          type="button"
                          className={styles.voterButton}
                          aria-label={t('reveal.reactToVoteOf', { name: nameOf(voter) })}
                          onClick={() => onReactTo(voter.playerId)}
                        >
                          <VoterContent voter={voter} result={result} letter={letter} />
                        </button>
                      ) : (
                        <span className={styles.voterButton}>
                          <VoterContent voter={voter} result={result} letter={letter} />
                        </span>
                      )}
                      {reactions.length > 0 && (
                        <ul
                          className={styles.voteReactions}
                          aria-label={t('reveal.reactionsToVote', { name: nameOf(voter) })}
                        >
                          {reactions.map(({ playerId, emoji }) => {
                            const reactor = playerOf(playerId);
                            return (
                              <li
                                key={playerId}
                                data-emoji={emoji}
                                data-reactor={reactor?.nickname}
                                title={reactor ? nameOf(reactor) : undefined}
                              >
                                {emoji}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
      {onReactTo && <p className={styles.reactHint}>{t('reveal.reactToVoteHint')}</p>}
      {absent.length > 0 && (
        <p className={styles.absent} data-testid="reveal-did-not-vote">
          <span className={styles.absentAvatars}>
            {absent.map((player) => (
              <Avatar key={player.playerId} avatar={player.avatar} size="xs" />
            ))}
          </span>
          {t('reveal.didNotVote', {
            count: absent.length,
            names: list(absent.map((player) => nameOf(player))),
          })}
        </p>
      )}
    </>
  );
}

/** The avatar and the nickname of who voted an option, with how the prediction of the player went. */
function VoterContent({
  voter,
  result,
  letter,
}: {
  readonly voter: Player;
  readonly result: 'self' | 'none' | 'right' | 'missed';
  readonly letter: string;
}) {
  const { t } = useTranslation();
  const nameOf = usePlayerName();
  return (
    <>
      <Avatar avatar={voter.avatar} size="s" />
      <span aria-hidden="true">{nameOf(voter)}</span>
      {result === 'missed' && (
        <span aria-hidden="true" className={styles.guess}>
          {t('reveal.guessed', { letter })}
        </span>
      )}
      {(result === 'right' || result === 'missed') && (
        <Icon name={result === 'right' ? 'check' : 'close'} size={18} />
      )}
    </>
  );
}

function AnonymousResult({
  reveal,
  dilemma,
  person,
  note,
}: Omit<ResultProps, 'game'> & {
  /** That nobody sees who voted what, in a room or in a sent game. */
  readonly note: string;
}) {
  const { t } = useTranslation();
  const didNot = reveal.didNotVoteCount;

  if (reveal.distribution === null) {
    const voted = reveal.voteCount;
    return (
      <div role="status" className={styles.fewVotes}>
        <Icon name="visibilityOff" size={24} />
        <div className={styles.fewVotesText}>
          <p className={styles.fewVotesTitle}>{t('reveal.fewVotesTitle')}</p>
          <p className={styles.fewVotesBody}>
            {voted === 0 ? t('reveal.fewVotesNobody') : t('reveal.fewVotesVoted', { count: voted })}
            {voted > 0 && didNot > 0 && <> {t('reveal.fewVotesDidNot', { count: didNot })}</>}.{' '}
            {t('reveal.fewVotesWhy')}
          </p>
        </div>
      </div>
    );
  }
  const predicted = reveal.yourDistributionPrediction;
  const predictedOf = (optionId: string) =>
    predicted?.find((share) => share.optionId === optionId)?.share;
  return (
    <div className={styles.distribution}>
      {optionsOf({ reveal, dilemma }, 'catalog').map((option) => {
        const share = predictedOf(option.optionId);
        return (
          <section key={option.optionId} className={styles.anonymousOption}>
            <div className={styles.optionHead}>
              <h2 className={styles.optionText}>
                <DilemmaText text={option.text} personInTheGap={person} />
              </h2>
              <span className={styles.optionCount}>
                {share === undefined
                  ? t('reveal.optionCount', { count: option.count, percent: option.percent })
                  : t('reveal.optionCountPredicted', {
                      count: option.count,
                      percent: option.percent,
                      predicted: `${share}%`,
                    })}
              </span>
            </div>
            <Bar
              percent={option.percent}
              color={option.color}
              predicted={share === undefined ? undefined : `${share}%`}
            />
          </section>
        );
      })}
      {reveal.yourPoints !== null && (
        <div role="status" className={styles.yourPrediction}>
          <span className={styles.yourPredictionText}>
            <span className={styles.yourPredictionTitle}>{t('reveal.yourPrediction')}</span>
            <span className={styles.yourPredictionHint}>{t('reveal.yourPredictionHint')}</span>
          </span>
          <span className={styles.yourPoints}>
            {t('reveal.points', { points: reveal.yourPoints })}
          </span>
        </div>
      )}
      <p className={styles.anonymousHint}>
        {didNot > 0 && <>{t('reveal.anonymousDidNotVote', { count: didNot })} </>}
        {note}
      </p>
    </div>
  );
}
