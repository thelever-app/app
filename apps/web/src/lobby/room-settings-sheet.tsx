import {
  type AmbienceDto,
  type AmbienceOrCustomDto,
  type AmbienceSettingsDto,
  type ChangeSettingsDto,
  GAP_MARKER,
  MAXIMUM_ROUNDS,
  MINIMUM_PLAYERS,
  type RoomSettingsDto,
  type RoundContentDto,
} from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { type ReactNode, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { Switch } from '../components/switch.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import { AdultsBadge } from '../components/adults-badge.tsx';
import { VariantBadges } from '../components/variant-badges.tsx';
import { AmbiencePicker } from './ambience-picker.tsx';
import { AMBIENCE_ICONS, ambienceWith, isForAdults, isNoFilter, toneOf } from './ambiences.ts';
import type { Category } from './categories.ts';
import { PickRoundDilemmaSheet } from './pick-round-dilemma-sheet.tsx';
import type { DilemmaSource } from './use-dilemma-search.ts';
import { roundNumbersByDilemma } from './rounds.ts';
import {
  allowedIn,
  ANY_CONTENT,
  type Origins,
  type PlaySettings,
  RandomRoundBody,
  randomSummary,
  RoundCard,
  type Translate,
} from './round-card.tsx';
import styles from './room-settings-sheet.module.css';
import sheet from './sheet.module.css';

interface RoomSettingsSheetProps {
  readonly settings: RoomSettingsDto;
  /** The ambience whose configuration the room has, or custom. */
  readonly ambience: AmbienceOrCustomDto;
  /** Someone in the room is under 18: nothing for adults can be turned on. */
  readonly hasPlayerUnderEighteen: boolean;
  /** Only what changed, with the ambience the host chose, if any; never empty. */
  readonly onSave: (changes: ChangeSettingsDto['changes']) => void;
  /** What each ambience sets in the room, as the room server gives it to the host. */
  readonly ambiences: Readonly<Record<AmbienceDto, AmbienceSettingsDto>>;
  readonly onClose: () => void;
}

export type { PlaySettings } from './round-card.tsx';

/** The dilemma of a specific round, with what the screen knows to describe it. */
export interface RoundDilemma {
  readonly dilemmaId: string;
  readonly text: string;
  /** Only for one chosen in the settings. */
  readonly meta?: string;
}

/**
 * A round as the sender of a game is setting it. `key` tells it apart on screen; `id` is the one it
 * was given, none for a round being added. A specific round has no dilemma until one is chosen.
 */
export type DraftRound =
  | {
      readonly key: number;
      readonly id: number | undefined;
      readonly origin: 'random';
      readonly categories: readonly Category[] | null;
      readonly content: RoundContentDto;
    }
  | {
      readonly key: number;
      readonly id: number | undefined;
      readonly origin: 'specific';
      readonly dilemma: RoundDilemma | undefined;
    };

type Origin = DraftRound['origin'];

const TIMES_PER_DILEMMA = [45, 90, 120, 180] as const;

/** A sent game has random rounds and specific ones, whose dilemma its sender chooses. */
export const SENT_GAME_ORIGINS: Origins<Origin> = [
  ['random', 'shuffle'],
  ['specific', 'pushPin'],
];

/** What the rounds are, to tell whether they moved away from those of an ambience. */
function roundsKey(rounds: readonly DraftRound[]): string {
  return JSON.stringify(
    rounds.map((round) =>
      round.origin === 'random'
        ? { origin: round.origin, categories: round.categories, content: round.content }
        : { origin: round.origin, dilemmaId: round.dilemma?.dilemmaId },
    ),
  );
}

/** What changed between the settings the room has and the ones on screen. */
function changesBetween(before: RoomSettingsDto, after: RoomSettingsDto): Partial<RoomSettingsDto> {
  return Object.fromEntries(
    Object.entries(after).filter(([key, value]) => before[key as keyof RoomSettingsDto] !== value),
  ) as Partial<RoomSettingsDto>;
}

/** A round of the origin tapped, as new: random from every category, or still to fill. */
function withOrigin(round: DraftRound, origin: Origin): DraftRound {
  const { key, id } = round;
  return origin === 'random'
    ? { key, id, origin, categories: null, content: ANY_CONTENT }
    : { key, id, origin, dilemma: undefined };
}

/** The rounds an ambience sets, as new ones, with keys below `first`. */
export function presetRounds(preset: AmbienceSettingsDto['rounds'], first = -1): DraftRound[] {
  return preset.map(({ content }, index): DraftRound => ({
    key: first - index,
    id: undefined,
    origin: 'random',
    categories: null,
    content,
  }));
}

/** What the settings start from: the room as it is, or the ambience the host chose in them. */
interface Starting<S extends PlaySettings> {
  readonly ambience: AmbienceOrCustomDto;
  readonly settings: S;
  readonly rounds: readonly DraftRound[];
}

/** What the editor has on screen, for the way on to take. */
export interface EditedSettings<S extends PlaySettings> {
  readonly settings: S;
  readonly rounds: readonly DraftRound[];
  /** The ambience whose configuration it is, or custom. */
  readonly ambience: AmbienceOrCustomDto;
  /** The number of the first specific round still without a dilemma: nothing can be saved yet. */
  readonly unfilled: number | undefined;
  /** The ambience chosen in the settings, if one was and nothing it sets moved away from it. */
  readonly chosenAmbience: AmbienceDto | undefined;
}

/** What only some of the ways to play say on the settings, in their own words. */
export interface SettingsTexts {
  /** What choosing an ambience keeps. */
  readonly ambienceHint: string;
  /** Where the dilemma of each round comes from. */
  readonly roundsHint: string;
  /** What a compromising dilemma may do. */
  readonly compromisingHint: string;
  /** Why compromising dilemmas are locked: only an anonymous game has them. */
  readonly compromisingOnlyAnonymous: string;
  /** What the search of a specific round shows. */
  readonly pickHint: string;
}

export interface SettingsEditorProps<S extends PlaySettings> {
  readonly settings: S;
  readonly ambience: AmbienceOrCustomDto;
  readonly rounds: readonly DraftRound[];
  /** What each ambience sets. */
  readonly ambiences: Readonly<Record<AmbienceDto, AmbienceSettingsDto>>;
  /** Where the dilemma of a round may come from. */
  readonly origins: Origins<Origin>;
  /** Whether the settings set the rounds too: a room sets them in its lobby. */
  readonly withRounds?: boolean;
  /** How many rounds it plays at most: those of a room unless said. */
  readonly maximumRounds?: number;
  /** Why nothing for adults can be turned on, if it cannot: someone under 18 plays. */
  readonly adultsLocked: string | undefined;
  /** Why the game cannot be anonymous, if it cannot: too few people to send it to. */
  readonly anonymousLocked: string | undefined;
  /** Where the dilemma of a specific round is searched, for the settings on screen: stable. */
  readonly sourceFor: (settings: S) => DilemmaSource;
  readonly texts?: Partial<SettingsTexts>;
  readonly contentClassName: string;
  /** What the settings open with, where they are a screen of their own. */
  readonly intro?: ReactNode;
  /** How long it plays: the time per dilemma of a room, the deadline of a sent game. */
  readonly timing: (settings: S, change: (changes: Partial<S>) => void) => ReactNode;
  /** What goes right after how it is revealed, if anything: the predictions of a sent game. */
  readonly afterReveal?: (settings: S, change: (changes: Partial<S>) => void) => ReactNode;
  /** The way on, with what is on screen. */
  readonly children: (edited: EditedSettings<S>) => ReactNode;
}

/**
 * The settings of a game and its rounds, as the host of a room or the sender of a game sets them.
 * Choosing an ambience fills the fields in with what it sets; the ambience shows as custom once a
 * field it sets moves away from it. A change that rules out part of the content of a round takes it
 * back to any.
 */
export function SettingsEditor<S extends PlaySettings>({
  settings,
  ambience,
  rounds,
  ambiences,
  origins,
  withRounds = true,
  maximumRounds = MAXIMUM_ROUNDS,
  adultsLocked,
  anonymousLocked,
  sourceFor,
  texts = {},
  contentClassName,
  intro,
  timing,
  afterReveal,
  children,
}: SettingsEditorProps<S>) {
  const { t } = useTranslation();
  const minimumId = useId();
  const [draft, setDraft] = useState(settings);
  const [draftRounds, setDraftRounds] = useState<readonly DraftRound[]>(rounds);
  // Every round opens folded into its summary line; only the one being edited unfolds.
  const [unfolded, setUnfolded] = useState<number | undefined>(undefined);
  // Only one round shows its categories at a time.
  const [expanded, setExpanded] = useState<number | undefined>(undefined);
  const unfold = (key: number | undefined) => {
    setUnfolded(key);
    setExpanded(undefined);
  };
  const [choosingAmbience, setChoosingAmbience] = useState(false);
  // The ambience the settings were set to here, which the room takes with its rounds.
  const [chosenAmbience, setChosenAmbience] = useState<AmbienceDto | undefined>(undefined);
  const [starting, setStarting] = useState<Starting<S>>(() => ({ ambience, settings, rounds }));
  // The round whose dilemma is being chosen, over the settings.
  const [picking, setPicking] = useState<number | undefined>(undefined);
  const change = (changes: Partial<S>) => {
    const next = { ...draft, ...changes };
    // Making the game nominal turns compromising dilemmas off.
    if (next.variant === 'nominal') next.compromisingDilemmas = false;
    setDraft(next);
    setDraftRounds(
      draftRounds.map((round) =>
        round.origin === 'random' ? { ...round, content: allowedIn(next, round.content) } : round,
      ),
    );
  };
  const changeRound = (key: number, round: DraftRound) =>
    setDraftRounds(draftRounds.map((before) => (before.key === key ? round : before)));

  const dilemmaIdOf = (round: DraftRound) =>
    round.origin === 'specific' ? round.dilemma?.dilemmaId : undefined;

  const unfilledIndex = draftRounds.findIndex(
    (round) => round.origin === 'specific' && !round.dilemma,
  );
  const unfilled = unfilledIndex === -1 ? undefined : unfilledIndex + 1;
  const full = draftRounds.length >= maximumRounds;

  /** A key for a round being added, below every key on screen. */
  const newKey = () => Math.min(0, ...draftRounds.map((round) => round.key)) - 1;
  /** A round being added comes unfolded, to set it at once. */
  const addRound = () => {
    const key = newKey();
    setDraftRounds([
      ...draftRounds,
      { key, id: undefined, origin: 'random', categories: null, content: ANY_CONTENT },
    ]);
    unfold(key);
  };

  /** The fields take what the ambience sets, as new rounds. */
  const chooseAmbience = (option: AmbienceDto) => {
    const { variant, adultsOnly, compromisingDilemmas, rounds: preset } = ambiences[option];
    const next = { ...draft, variant, adultsOnly, compromisingDilemmas };
    const nextRounds = presetRounds(preset, newKey());
    setDraft(next);
    setDraftRounds(nextRounds);
    unfold(undefined);
    setChosenAmbience(option);
    setStarting({ ambience: option, settings: next, rounds: nextRounds });
  };

  // What an ambience sets: once a field of those moves away from where the settings started, it
  // is custom.
  const movedAway =
    draft.variant !== starting.settings.variant ||
    draft.adultsOnly !== starting.settings.adultsOnly ||
    draft.compromisingDilemmas !== starting.settings.compromisingDilemmas ||
    roundsKey(draftRounds) !== roundsKey(starting.rounds);
  const shownAmbience: AmbienceOrCustomDto = movedAway ? 'custom' : starting.ambience;

  const source = useMemo(() => sourceFor(draft), [sourceFor, draft]);
  const pickingIndex = draftRounds.findIndex(({ key }) => key === picking);
  const pickingRound = draftRounds[pickingIndex];
  // The tone and the switch of the ambience on screen; with none, the switch says whether the game
  // is anonymous with compromising dilemmas, as the no filter ones are.
  const shownTone = shownAmbience === 'custom' ? undefined : toneOf(shownAmbience);
  const shownNoFilter =
    shownAmbience === 'custom'
      ? draft.variant === 'anonymous' && draft.compromisingDilemmas
      : isNoFilter(shownAmbience);
  // The tone the switch keeps: with none on screen, Spicy if the game has dilemmas for adults.
  const customTone = shownTone ?? (draft.adultsOnly ? 'spicy' : 'classic');

  return (
    <>
      <div className={contentClassName}>
        {intro}
        <div className={styles.ambienceCard}>
          <button
            type="button"
            className={styles.ambienceTop}
            aria-expanded={choosingAmbience}
            aria-controls="settings-ambiences"
            onClick={() => setChoosingAmbience(!choosingAmbience)}
          >
            <Icon name={AMBIENCE_ICONS[shownAmbience]} size={22} />
            <span className={styles.ambienceNow}>
              <span className={styles.ambienceLabel}>{t('settings.ambience.label')}</span>
              <span className={styles.ambienceName}>{t(`ambience.${shownAmbience}.name`)}</span>
              <span className={styles.ambienceBadges}>
                <VariantBadges variant={draft.variant} withAnonymous />
                {shownAmbience !== 'custom' && isForAdults(shownAmbience) && <AdultsBadge />}
              </span>
            </span>
            <span className={styles.ambienceChange}>
              {t('settings.ambience.change')}
              <Icon name={choosingAmbience ? 'expandLess' : 'expandMore'} size={22} />
            </span>
          </button>
          {choosingAmbience && (
            <div id="settings-ambiences" className={styles.ambienceOptions}>
              <span className={sheet.hint}>
                {texts.ambienceHint ?? t('settings.ambience.hint')}
              </span>
              <AmbiencePicker
                tone={shownTone}
                noFilter={shownNoFilter}
                onTone={(tone) => chooseAmbience(ambienceWith(tone, shownNoFilter))}
                onNoFilter={(on) => chooseAmbience(ambienceWith(customTone, on))}
                toneLocked={(tone) => (tone === 'spicy' ? adultsLocked : undefined)}
                noFilterLocked={anonymousLocked}
                size="option"
                label={t('settings.ambience.label')}
              />
            </div>
          )}
        </div>

        <fieldset className={styles.group}>
          <legend className={styles.legend}>{t('settings.reveal')}</legend>
          <div className={styles.segmented}>
            {(['nominal', 'anonymous'] as const).map((variant) => (
              <label key={variant} className={`${styles.segment} ${styles.variantSegment}`}>
                <input
                  type="radio"
                  name="variant"
                  checked={draft.variant === variant}
                  disabled={variant === 'anonymous' && anonymousLocked !== undefined}
                  aria-describedby={`${minimumId}-${variant}`}
                  onChange={() => change({ variant } as Partial<S>)}
                />
                <span className={styles.variantName}>
                  <Icon name={variant === 'nominal' ? 'visibility' : 'visibilityOff'} size={18} />
                  {t(`settings.${variant}`)}
                </span>
                <span
                  id={`${minimumId}-${variant}`}
                  aria-hidden="true"
                  className={styles.variantMinimum}
                  data-testid={`minimum-players-${variant}`}
                >
                  {t('badges.players', { minimum: MINIMUM_PLAYERS[variant] })}
                </span>
              </label>
            ))}
          </div>
          <span className={sheet.hint}>
            {anonymousLocked ??
              t(draft.variant === 'nominal' ? 'settings.nominalHint' : 'settings.anonymousHint')}
          </span>
        </fieldset>

        {afterReveal?.(draft, change)}

        <label className={styles.switch}>
          <span className={styles.switchText}>
            <span className={styles.switchLabel}>{t('settings.adultsOnly.label')}</span>
            <span className={sheet.hint}>
              {adultsLocked && !draft.adultsOnly ? adultsLocked : t('settings.adultsOnly.hint')}
            </span>
          </span>
          <Switch
            checked={draft.adultsOnly}
            disabled={adultsLocked !== undefined && !draft.adultsOnly}
            onChange={(event) => change({ adultsOnly: event.target.checked } as Partial<S>)}
          />
        </label>

        <label className={styles.switch}>
          <span className={styles.switchText}>
            <span className={styles.switchLabel}>{t('settings.compromising.label')}</span>
            <span className={sheet.hint}>
              {draft.variant === 'anonymous'
                ? (texts.compromisingHint ?? t('settings.compromising.hint'))
                : (texts.compromisingOnlyAnonymous ?? t('settings.compromising.onlyAnonymous'))}
            </span>
          </span>
          <Switch
            checked={draft.compromisingDilemmas}
            disabled={draft.variant !== 'anonymous'}
            onChange={(event) =>
              change({ compromisingDilemmas: event.target.checked } as Partial<S>)
            }
          />
        </label>

        {timing(draft, change)}

        {withRounds && (
          <section className={styles.roundsSection} aria-labelledby="settings-rounds">
            <div className={styles.roundsTop}>
              <h2 id="settings-rounds" className={styles.legend}>
                {t('settings.rounds.title', { count: draftRounds.length })}
              </h2>
              <span className={sheet.hint}>
                {t('settings.rounds.range', { maximum: maximumRounds })}
              </span>
            </div>
            <span className={sheet.hint}>{texts.roundsHint ?? t('settings.rounds.hint')}</span>
            {draft.adultsOnly !== draft.compromisingDilemmas && (
              <p className={styles.contentHint}>
                <Icon name="info" size={20} />
                <span>
                  {t(
                    draft.adultsOnly
                      ? 'settings.content.needsCompromising'
                      : 'settings.content.needsAdults',
                  )}
                </span>
              </p>
            )}
            <ol className={styles.rounds}>
              {draftRounds.map((round, index) => (
                <RoundCard
                  key={round.key}
                  number={index + 1}
                  origin={round.origin}
                  origins={origins}
                  summary={summaryOf(
                    round,
                    draft,
                    t('pickDilemmas.someone'),
                    t as unknown as Translate,
                  )}
                  unfolded={unfolded === round.key}
                  onUnfold={(open) => unfold(open ? round.key : undefined)}
                  onOrigin={(origin) => changeRound(round.key, withOrigin(round, origin))}
                  removable={draftRounds.length > 1}
                  onRemove={() => {
                    setDraftRounds(draftRounds.filter(({ key }) => key !== round.key));
                    unfold(undefined);
                  }}
                  onDone={() => unfold(undefined)}
                >
                  {round.origin === 'random' ? (
                    <RandomRoundBody
                      number={index + 1}
                      categories={round.categories}
                      content={round.content}
                      settings={draft}
                      expanded={expanded === round.key}
                      onExpand={(open) => setExpanded(open ? round.key : undefined)}
                      onChange={(changed) => changeRound(round.key, { ...round, ...changed })}
                    />
                  ) : (
                    <SpecificRoundBody
                      number={index + 1}
                      dilemma={round.dilemma}
                      onPick={() => setPicking(round.key)}
                    />
                  )}
                </RoundCard>
              ))}
            </ol>
            <button type="button" className={styles.addRound} disabled={full} onClick={addRound}>
              <Icon name="add" size={22} />
              {full
                ? t('settings.rounds.full', { maximum: maximumRounds })
                : t('settings.rounds.add')}
            </button>
          </section>
        )}

        <label className={styles.switch}>
          <span className={styles.switchText}>
            <span className={styles.switchLabel}>{t('settings.newDilemmas.label')}</span>
            <span className={sheet.hint}>{t('settings.newDilemmas.hint')}</span>
          </span>
          <Switch
            checked={draft.newDilemmas}
            onChange={(event) => change({ newDilemmas: event.target.checked } as Partial<S>)}
          />
        </label>
      </div>
      {children({
        settings: draft,
        rounds: draftRounds,
        ambience: shownAmbience,
        unfilled,
        chosenAmbience: shownAmbience === 'custom' ? undefined : chosenAmbience,
      })}
      {pickingRound && (
        <PickRoundDilemmaSheet
          source={source}
          hint={texts.pickHint}
          roundNumber={pickingIndex + 1}
          current={dilemmaIdOf(pickingRound)}
          taken={roundNumbersByDilemma(
            draftRounds.map((round) => (round === pickingRound ? undefined : dilemmaIdOf(round))),
          )}
          onPick={({ dilemmaId, text, category, optionCount }) =>
            changeRound(pickingRound.key, {
              key: pickingRound.key,
              id: pickingRound.id,
              origin: 'specific',
              dilemma: {
                dilemmaId,
                text,
                meta: [
                  t(`categories.${category}`, { defaultValue: category }),
                  t('pickDilemmas.options', { count: optionCount }),
                ].join(' · '),
              },
            })
          }
          onClose={() => setPicking(undefined)}
        />
      )}
    </>
  );
}

/**
 * The host changes the settings of the room before starting; the room only takes them on saving,
 * and only what changed. Choosing an ambience sends it, which sets up its rounds in the lobby.
 */
export function RoomSettingsSheet({
  settings,
  ambience,
  hasPlayerUnderEighteen,
  onSave,
  ambiences,
  onClose,
}: RoomSettingsSheetProps) {
  const { t } = useTranslation();

  /** Sends what changed, with the ambience the host chose, if any. */
  const save = (draft: RoomSettingsDto, chosen: AmbienceDto | undefined) => {
    const changes: ChangeSettingsDto['changes'] = {
      ...changesBetween(settings, draft),
      ...(chosen && { ambience: chosen }),
    };
    if (Object.keys(changes).length > 0) onSave(changes);
    onClose();
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={sheet.sheet} aria-describedby={undefined}>
          <div aria-hidden="true" className={sheet.handle} />
          <div className={sheet.top}>
            <Dialog.Title className={sheet.title}>{t('settings.title')}</Dialog.Title>
            <Dialog.Close className={sheet.close} aria-label={t('settings.close')}>
              <Icon name="close" />
            </Dialog.Close>
          </div>
          <SettingsEditor
            settings={settings}
            ambience={ambience}
            rounds={NO_ROUNDS}
            withRounds={false}
            ambiences={ambiences}
            origins={SENT_GAME_ORIGINS}
            adultsLocked={hasPlayerUnderEighteen ? t('ambience.minorInRoom') : undefined}
            anonymousLocked={undefined}
            sourceFor={NO_SOURCE}
            texts={{ ambienceHint: t('settings.ambience.roomHint') }}
            contentClassName={`${sheet.content} ${styles.content}`}
            timing={(draft, change) => (
              <fieldset className={styles.group}>
                <legend className={styles.legend}>{t('settings.timePerDilemma')}</legend>
                <div className={styles.options}>
                  {TIMES_PER_DILEMMA.map((timePerDilemmaSeconds) => (
                    <label key={timePerDilemmaSeconds} className={styles.option}>
                      <input
                        type="radio"
                        name="timePerDilemma"
                        checked={draft.timePerDilemmaSeconds === timePerDilemmaSeconds}
                        onChange={() => change({ timePerDilemmaSeconds })}
                      />
                      {t('settings.seconds', { count: timePerDilemmaSeconds })}
                    </label>
                  ))}
                </div>
                <span className={sheet.hint}>{t('settings.timeHint')}</span>
              </fieldset>
            )}
          >
            {({ settings: draft, chosenAmbience }) => (
              <div className={sheet.footer}>
                <button
                  type="button"
                  className={sheet.primary}
                  onClick={() => save(draft, chosenAmbience)}
                >
                  {t('settings.save')}
                </button>
              </div>
            )}
          </SettingsEditor>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The settings of a room have no rounds: they are set in the lobby. */
const NO_ROUNDS: readonly DraftRound[] = [];

/** Nothing is searched where there are no rounds. */
function NO_SOURCE(): DilemmaSource {
  return { key: 'none', search: () => Promise.resolve({ dilemmas: [] }) };
}

interface SpecificRoundBodyProps {
  readonly number: number;
  readonly dilemma: RoundDilemma | undefined;
  readonly onPick: () => void;
}

/** The dilemma of a specific round, to change it, or the way to choose it. */
function SpecificRoundBody({ number, dilemma, onPick }: SpecificRoundBodyProps) {
  const { t } = useTranslation();
  const someone = t('pickDilemmas.someone');
  return dilemma ? (
    <div className={styles.specific}>
      <span className={styles.specificText}>
        <span className={styles.specificTitle}>
          <DilemmaText text={dilemma.text} personInTheGap={someone} />
        </span>
        {dilemma.meta && <span className={sheet.hint}>{dilemma.meta}</span>}
      </span>
      <button
        type="button"
        className={styles.change}
        aria-label={t('settings.rounds.changeLabel', { number })}
        onClick={onPick}
      >
        {t('settings.rounds.change')}
      </button>
    </div>
  ) : (
    <button
      type="button"
      className={styles.choose}
      aria-label={t('settings.rounds.chooseLabel', { number })}
      onClick={onPick}
    >
      {t('settings.rounds.choose')}
      <Icon name="chevronRight" size={22} />
    </button>
  );
}

/** The line a folded round of a sent game reads: its random content, or its dilemma. */
function summaryOf(
  round: DraftRound,
  settings: PlaySettings,
  someone: string,
  t: Translate,
): string {
  if (round.origin === 'random') {
    return randomSummary(round.categories, round.content, settings, t);
  }
  return round.dilemma
    ? t('settings.rounds.summary.specific', {
        title: round.dilemma.text.replaceAll(GAP_MARKER, someone),
      })
    : t('settings.rounds.summary.missingDilemma');
}
