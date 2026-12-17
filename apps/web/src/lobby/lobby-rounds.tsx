import {
  GAP_MARKER,
  type LobbyRoundDto,
  MAXIMUM_ROUNDS,
  type RoomStateDto,
  type RoundSettingsDto,
} from '@thelever-app/protocol';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import {
  ANY_CONTENT,
  type Origins,
  RandomRoundBody,
  randomSummary,
  RoundCard,
  type Translate,
} from './round-card.tsx';
import cards from './room-settings-sheet.module.css';
import styles from './lobby-rounds.module.css';

/** Where the dilemma of a round of the lobby comes from. */
type Origin = LobbyRoundDto['origin'];

const ORIGINS: Origins<Origin> = [
  ['random', 'shuffle'],
  ['specific', 'pushPin'],
  ['new', 'editNote'],
];

/** The rounds as the room takes them, whole and in order, each with its id. */
export function roundSettingsOf(rounds: readonly LobbyRoundDto[]): RoundSettingsDto[] {
  return rounds.map((round): RoundSettingsDto => {
    const id = round.roundId;
    return round.origin === 'random'
      ? { id, origin: 'random', categories: round.categories, content: round.content }
      : { id, origin: round.origin };
  });
}

interface LobbyRoundsProps {
  readonly lobby: RoomStateDto;
  readonly isHost: boolean;
  /** Whether the player has an account, which creating a dilemma needs. */
  readonly signedIn: boolean;
  /** The round unfolded, if any: only one at a time. */
  readonly unfolded: number | undefined;
  readonly onUnfold: (roundId: number | undefined) => void;
  /** The round whose categories show, if any. */
  readonly expanded: number | undefined;
  readonly onExpand: (roundId: number | undefined) => void;
  /** The rounds another player filled while this player was on them. */
  readonly justTaken: ReadonlySet<number>;
  /** Every round, whole and in order, as the player changed them. */
  readonly onChange: (rounds: RoundSettingsDto[]) => void;
  /** A round is added at the end, which then unfolds. */
  readonly onAdd: (rounds: RoundSettingsDto[]) => void;
  readonly onPick: (roundId: number) => void;
  readonly onCreate: (roundId: number) => void;
  readonly onEdit: (roundId: number, dilemmaId: string) => void;
  readonly onSignIn: (roundId: number) => void;
  readonly onEmpty: (roundId: number) => void;
}

/**
 * The rounds of the lobby, folded into their summary lines, which every player changes: where the
 * dilemma of each one comes from, its categories and content, or its dilemma. Only the player who
 * put the dilemma of a round sees it and changes it; the others see that someone put it, and the
 * host can empty it.
 */
export function LobbyRounds({
  lobby,
  isHost,
  signedIn,
  unfolded,
  onUnfold,
  expanded,
  onExpand,
  justTaken,
  onChange,
  onAdd,
  onPick,
  onCreate,
  onEdit,
  onSignIn,
  onEmpty,
}: LobbyRoundsProps) {
  const { t } = useTranslation();
  const say = t as unknown as Translate;
  const someone = t('pickDilemmas.someone');
  const { rounds, settings } = lobby;
  const current = roundSettingsOf(rounds);
  const full = rounds.length >= MAXIMUM_ROUNDS;
  const replaced = (roundId: number, round: RoundSettingsDto) =>
    current.map((before) => (before.id === roundId ? round : before));

  return (
    <section className={cards.roundsSection} aria-labelledby="lobby-rounds">
      <div className={cards.roundsTop}>
        <h2 id="lobby-rounds" className={styles.signage}>
          {t('lobby.rounds.title', { count: rounds.length })}
        </h2>
        <span className={styles.caption}>
          {t('settings.rounds.range', { maximum: MAXIMUM_ROUNDS })}
        </span>
      </div>
      <span className={styles.caption}>
        {settings.variant === 'anonymous'
          ? t('lobby.rounds.helpAnonymous')
          : t('lobby.rounds.helpNominal')}
      </span>
      <ol className={cards.rounds}>
        {rounds.map((round, index) => {
          const number = index + 1;
          const { roundId } = round;
          const another = round.origin !== 'random' && round.putBy === 'another';
          return (
            <RoundCard
              key={roundId}
              number={number}
              origin={round.origin}
              origins={another ? undefined : ORIGINS}
              summary={summaryOf(round, settings, someone, say)}
              unfolded={unfolded === roundId}
              onUnfold={(open) => onUnfold(open ? roundId : undefined)}
              onOrigin={(origin) =>
                onChange(
                  replaced(
                    roundId,
                    origin === 'random'
                      ? { id: roundId, origin, categories: null, content: ANY_CONTENT }
                      : { id: roundId, origin },
                  ),
                )
              }
              removable={rounds.length > 1}
              onRemove={() => {
                onUnfold(undefined);
                onChange(current.filter(({ id }) => id !== roundId));
              }}
            >
              {round.origin === 'random' ? (
                <RandomRoundBody
                  number={number}
                  categories={round.categories}
                  content={round.content}
                  settings={settings}
                  expanded={expanded === roundId}
                  onExpand={(open) => onExpand(open ? roundId : undefined)}
                  onChange={({ categories, content }) =>
                    onChange(
                      replaced(roundId, {
                        id: roundId,
                        origin: 'random',
                        categories: categories && [...categories],
                        content,
                      }),
                    )
                  }
                />
              ) : round.putBy === 'another' ? (
                <div
                  role="status"
                  className={styles.others}
                  data-just-taken={justTaken.has(roundId) || undefined}
                >
                  <span className={styles.othersText}>
                    <Icon name={justTaken.has(roundId) ? 'info' : 'visibilityOff'} size={20} />
                    <span>
                      {justTaken.has(roundId)
                        ? t('lobby.rounds.justTaken')
                        : t('lobby.rounds.putByAnother')}
                    </span>
                  </span>
                  {isHost && (
                    <button
                      type="button"
                      className={cards.change}
                      aria-label={t('lobby.rounds.clearLabel', { number })}
                      onClick={() => onEmpty(roundId)}
                    >
                      {t('lobby.rounds.empty')}
                    </button>
                  )}
                </div>
              ) : round.putBy === 'you' && round.dilemma ? (
                <div className={cards.specific}>
                  <span className={cards.specificText}>
                    <span className={cards.specificTitle}>
                      <DilemmaText text={round.dilemma.text} personInTheGap={someone} />
                    </span>
                    <span className={styles.caption}>
                      {round.origin === 'new'
                        ? t('lobby.rounds.yourNewDilemma')
                        : t('lobby.rounds.chosenByYouOnly')}
                    </span>
                  </span>
                  {round.origin === 'new' ? (
                    <button
                      type="button"
                      className={cards.change}
                      aria-label={t('lobby.rounds.editLabel', { number })}
                      onClick={() => round.dilemma && onEdit(roundId, round.dilemma.dilemmaId)}
                    >
                      {t('lobby.rounds.edit')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={cards.change}
                      aria-label={t('settings.rounds.changeLabel', { number })}
                      onClick={() => onPick(roundId)}
                    >
                      {t('settings.rounds.change')}
                    </button>
                  )}
                </div>
              ) : round.origin === 'specific' ? (
                <button
                  type="button"
                  className={cards.choose}
                  aria-label={t('lobby.rounds.chooseLabel', { number })}
                  onClick={() => onPick(roundId)}
                >
                  {t('settings.rounds.choose')}
                  <Icon name="chevronRight" size={22} />
                </button>
              ) : (
                <button
                  type="button"
                  className={`${cards.choose} ${styles.create}`}
                  aria-label={signedIn ? t('lobby.rounds.createLabel', { number }) : undefined}
                  onClick={() => (signedIn ? onCreate(roundId) : onSignIn(roundId))}
                >
                  {signedIn ? t('lobby.rounds.create') : t('account.signIn')}
                  <Icon name="chevronRight" size={22} />
                </button>
              )}
            </RoundCard>
          );
        })}
      </ol>
      <button
        type="button"
        className={cards.addRound}
        disabled={full}
        onClick={() =>
          onAdd([...current, { origin: 'random', categories: null, content: ANY_CONTENT }])
        }
      >
        <Icon name="add" size={22} />
        {full ? t('settings.rounds.full', { maximum: MAXIMUM_ROUNDS }) : t('settings.rounds.add')}
      </button>
    </section>
  );
}

/**
 * The line a folded round reads: the categories and content of a random one, or that it has
 * nothing left to play in a rematch; of one with a
 * dilemma, the dilemma for who put it and that another player put it for the rest; else that a
 * random one plays.
 */
function summaryOf(
  round: LobbyRoundDto,
  settings: RoomStateDto['settings'],
  someone: string,
  t: Translate,
): string {
  if (round.origin === 'random') {
    return round.withoutNewDilemmas
      ? t('lobby.noNewDilemmas')
      : randomSummary(round.categories, round.content, settings, t);
  }
  if (round.putBy === 'another') return t('lobby.rounds.summary.another');
  if (round.dilemma) {
    return t('settings.rounds.summary.specific', {
      title: round.dilemma.text.replaceAll(GAP_MARKER, someone),
    });
  }
  return t('lobby.rounds.summary.empty');
}
