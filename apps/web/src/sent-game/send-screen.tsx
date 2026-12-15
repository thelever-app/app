import type { TFunction } from 'i18next';
import {
  AMBIENCE_SETTINGS,
  MAXIMUM_MEMBERS,
  MAXIMUM_SENT_GAME_DILEMMAS,
  MEMBERS_TO_PREDICT_THREE_PER_DILEMMA,
  SENT_GAME_DILEMMAS,
  type SentGamePredictionsDto,
  type AmbienceDto,
  type AmbienceOrCustomDto,
  type AvatarDto,
  type DeadlineHoursDto,
  NICKNAME_MAX_LENGTH,
  type SendGameRequestDto,
  type SentGameDto,
  withoutHiddenCharacters,
} from '@thelever-app/protocol';
import { type ReactNode, useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { AvatarButton } from '../avatar/avatar-button.tsx';
import { randomAvatar } from '../avatar/random-avatar.ts';
import { FailedNotice } from '../components/failed-notice.tsx';
import { Icon } from '../components/icon.tsx';
import { StatusScreen } from '../components/status-screen.tsx';
import { VariantBadges } from '../components/variant-badges.tsx';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { GameMenu } from '../game/game-menu.tsx';
import { playedDilemmas } from '../game/played-dilemmas.ts';
import { deviceLanguage } from '../i18n/i18n.ts';
import { lastNickname, rememberNickname } from '../identity/last-nickname.ts';
import { AMBIENCE_ICONS, AMBIENCES, isForAdults, variantOf } from '../lobby/ambiences.ts';
import { AvatarPickerSheet } from '../lobby/avatar-picker-sheet.tsx';
import {
  type DraftRound,
  type EditedSettings,
  type PlaySettings,
  presetRounds,
  SENT_GAME_ORIGINS,
  SettingsEditor,
} from '../lobby/room-settings-sheet.tsx';
import settingsStyles from '../lobby/room-settings-sheet.module.css';
import sheet from '../lobby/sheet.module.css';
import type { DilemmaSource } from '../lobby/use-dilemma-search.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { codeOf } from '../screens/room-error.ts';
import { useAccessGate } from '../screens/use-access-gate.tsx';
import form from '../screens/form.module.css';
import screen from '../screens/screen.module.css';
import {
  canAdd,
  cannotAdd,
  fitsPeople,
  missingWho,
  peopleOf,
  sendWizard,
  startWizard,
  type ResultDilemma,
  type SendAction,
  type SendWizard,
  type Sent,
} from './send-wizard.ts';
import { CloseNowDialog, ManageSheet, TakeOutDialog } from './manage-sheet.tsx';
import { sentGameLink, sentGamePath } from './sent-game-paths.ts';
import { shareWithLink } from './share-sent-game.ts';
import {
  closingOf,
  eyebrowOf,
  SentPeople,
  SentStatusHeader,
  StatusAction,
} from './sent-status.tsx';
import { type WhenParts, whenOf, whenPartsOf } from './when.ts';
import styles from './send-screen.module.css';
import { useGoHome } from '../navigation/app-history.ts';

/** What «Enviar otra al grupo» opens the steps with: the same group, the new sender first. */
export interface SendAnother {
  readonly nickname: string;
  readonly avatar: AvatarDto;
  readonly members: readonly string[];
}

/**
 * The settings of a sent game: those of every way to play, its deadline and, in a nominal one, how
 * many each member predicts.
 */
type SentSettings = PlaySettings & {
  readonly deadlineHours: DeadlineHoursDto;
  readonly predictions: SentGamePredictionsDto;
};

const PREDICTIONS: readonly SentGamePredictionsDto[] = ['everyone', 'three-per-dilemma'];

type SentRound = NonNullable<SendGameRequestDto['settings']>['rounds'][number];

const DEADLINES: readonly DeadlineHoursDto[] = [24, 72, 168];
const HOUR_MS = 60 * 60 * 1000;

/**
 * When a game sent now closes, as the message to the group says it, on the clock of this device:
 * the server, which makes the preview of the link, has no clock of the sender to say it with.
 */
function deadlineTextOf(deadlineHours: number, t: TFunction, language: string): string {
  const now = new Date();
  return whenOf(new Date(now.getTime() + deadlineHours * HOUR_MS), now, t, language);
}
const STEPS = ['who', 'ambience', 'settings'] as const;

/** The longest name of a sent game, as the room server takes it. */
const GAME_NAME_MAX_LENGTH = 40;

/**
 * What «Enviar a un grupo» opens the steps with, from a result: the ambience it was played in, which
 * a custom one leaves to choose, and its dilemma for the first round.
 */
export interface SendDilemma {
  readonly ambience: AmbienceOrCustomDto;
  readonly dilemma: ResultDilemma;
}

/** Whether the location state brings the dilemma of a result. */
function isSendDilemma(state: unknown): state is SendDilemma {
  return (
    typeof state === 'object' &&
    state !== null &&
    'dilemma' in state &&
    typeof (state as SendDilemma).dilemma?.dilemmaId === 'string'
  );
}

/** Whether the location state brings the group of another sent game. */
function isSendAnother(state: unknown): state is SendAnother {
  return (
    typeof state === 'object' &&
    state !== null &&
    'members' in state &&
    Array.isArray((state as SendAnother).members)
  );
}

/**
 * /send: the three steps to send a game to the group, on one address: who plays, the ambience and
 * the settings; then the share sheet of the phone, and «Ahora vota tú». From the end of a sent
 * game, the steps open with the same group already written.
 */
export function SendScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const goHome = useGoHome();
  const { state: another } = useLocation();
  const [wizard, dispatch] = useReducer(sendWizard, another, (from: unknown) =>
    isSendAnother(from)
      ? startWizard({ ...from, fromAnother: true })
      : startWizard({
          nickname: lastNickname(),
          avatar: randomAvatar(),
          ...(isSendDilemma(from) && {
            dilemma: from.dilemma,
            ...(from.ambience !== 'custom' && { ambience: from.ambience }),
          }),
        }),
  );
  // Without a share sheet the link is copied, on sending or later: the screen says so.
  const [copied, setCopied] = useState(false);
  const onCopied = () => setCopied(true);
  const home = () => goHome();
  useStepsInHistory(wizard, dispatch);

  if (wizard.sent) {
    return (
      <SentScreen
        wizard={wizard}
        sent={wizard.sent}
        copied={copied}
        onCopied={onCopied}
        onHome={home}
      />
    );
  }
  const number = STEPS.indexOf(wizard.step as (typeof STEPS)[number]) + 1;
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <header className={styles.header}>
        <div className={styles.top}>
          {wizard.step === 'who' ? (
            <button
              type="button"
              className={styles.back}
              aria-label={t('sentGame.send.close')}
              onClick={home}
            >
              <Icon name="close" />
            </button>
          ) : (
            <button
              type="button"
              className={styles.back}
              aria-label={t('sentGame.send.back')}
              onClick={() => void navigate(-1)}
            >
              <Icon name="arrowBack" />
            </button>
          )}
          <span className={styles.what}>{t('sentGame.send.title')}</span>
          <span className={styles.stepOf}>
            {t('sentGame.send.step', { step: number, total: STEPS.length })}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={t('sentGame.send.progress')}
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={number}
          className={styles.progress}
        >
          {STEPS.map((step, index) => (
            <span key={step} data-done={index < number || undefined} />
          ))}
        </div>
      </header>
      {wizard.step === 'who' && <WhoStep wizard={wizard} dispatch={dispatch} />}
      {wizard.step === 'ambience' && <AmbienceStep wizard={wizard} dispatch={dispatch} />}
      {wizard.step === 'settings' && wizard.ambience && (
        <SettingsStep
          wizard={wizard}
          ambience={wizard.ambience}
          dispatch={dispatch}
          onCopied={onCopied}
        />
      )}
    </div>
  );
}

/** Whether the address names a step to send: the first one has none. */
function stepOf(search: URLSearchParams): (typeof STEPS)[number] {
  const named = search.get('step');
  return STEPS.find((step) => step === named) ?? 'who';
}

/**
 * Each step to send is an entry of the history, «?step=ambience»: going on adds one, and going back,
 * with the button or the gesture of the phone, goes back a step with what was written. Reloaded on
 * a later step, the steps start again from the first.
 */
function useStepsInHistory(wizard: SendWizard, dispatch: (action: SendAction) => void): void {
  const [search, setSearch] = useSearchParams();
  const onAddress = stepOf(search);
  const shown = useRef(wizard.step);
  useEffect(() => {
    if (wizard.step === 'sent') return;
    const wizardAt = STEPS.indexOf(wizard.step);
    const addressAt = STEPS.indexOf(onAddress);
    const wentOn = shown.current !== wizard.step;
    shown.current = wizard.step;
    if (wizardAt === addressAt) return;
    if (!wentOn) {
      // The history moved, one step or several: the wizard goes there, as far as its steps let it.
      dispatch({ type: 'to', step: onAddress });
    } else if (wizardAt > addressAt) {
      setSearch({ step: wizard.step });
    } else {
      setSearch(wizardAt === 0 ? {} : { step: wizard.step }, { replace: true });
    }
  }, [wizard.step, onAddress, setSearch, dispatch]);
}

interface StepProps {
  readonly wizard: SendWizard;
  readonly dispatch: (action: SendAction) => void;
}

function Intro({ title, lead }: { readonly title: string; readonly lead: string }) {
  return (
    <div className={styles.intro}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.lead}>{lead}</p>
    </div>
  );
}

function Footer({ children }: { readonly children: ReactNode }) {
  return <footer className={styles.footer}>{children}</footer>;
}

/** «¿Quién juega?»: the sender's nickname and avatar, and the nicknames of the others. */
function WhoStep({ wizard, dispatch }: StepProps) {
  const { t } = useTranslation();
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const missing = missingWho(wizard);
  const refused = cannotAdd(wizard);
  const add = () => dispatch({ type: 'add' });
  return (
    <>
      <main className={styles.main} tabIndex={0}>
        <Intro title={t('sentGame.send.who.title')} lead={t('sentGame.send.who.lead')} />
        <label className={form.field}>
          {t('sentGame.send.who.name')}
          <input
            className={form.input}
            name="game-name"
            maxLength={GAME_NAME_MAX_LENGTH}
            autoComplete="off"
            placeholder={t('sentGame.send.who.namePlaceholder')}
            value={wizard.name}
            onChange={(event) =>
              dispatch({ type: 'name', name: withoutHiddenCharacters(event.target.value) })
            }
          />
        </label>
        <div className={form.identity}>
          <AvatarButton avatar={wizard.avatar} onClick={() => setPickingAvatar(true)} />
          <label className={form.field}>
            {t('createRoom.nickname')}
            <input
              className={form.input}
              name="nickname"
              maxLength={NICKNAME_MAX_LENGTH}
              autoComplete="nickname"
              placeholder={t('createRoom.nicknamePlaceholder')}
              value={wizard.nickname}
              onChange={(event) =>
                dispatch({
                  type: 'nickname',
                  nickname: withoutHiddenCharacters(event.target.value),
                })
              }
            />
          </label>
        </div>
        <div className={styles.others}>
          <span className={styles.label} id="send-others">
            {t('sentGame.send.who.others')}
          </span>
          {wizard.members.length > 0 && (
            <ul className={styles.chips} aria-labelledby="send-others">
              {wizard.members.map((member) => (
                <li key={member} className={styles.chip}>
                  {member}
                  <button
                    type="button"
                    aria-label={t('sentGame.send.who.remove', { name: member })}
                    onClick={() => dispatch({ type: 'remove', nickname: member })}
                  >
                    <Icon name="close" size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form
            className={styles.addRow}
            onSubmit={(event) => {
              event.preventDefault();
              add();
            }}
          >
            <input
              className={form.input}
              aria-label={t('sentGame.send.who.other')}
              placeholder={t('sentGame.send.who.other')}
              maxLength={NICKNAME_MAX_LENGTH}
              autoComplete="off"
              value={wizard.draft}
              onChange={(event) =>
                dispatch({ type: 'draft', draft: withoutHiddenCharacters(event.target.value) })
              }
            />
            <button
              type="submit"
              className={styles.add}
              disabled={!canAdd(wizard)}
              aria-describedby={refused && 'send-cannot-add'}
            >
              {t('sentGame.send.who.add')}
            </button>
          </form>
          {refused && (
            <p id="send-cannot-add" role="status" className={styles.refused}>
              {refused === 'repeated'
                ? t('sentGame.send.who.repeated')
                : t('sentGame.send.who.full', { count: MAXIMUM_MEMBERS })}
            </p>
          )}
          <p className={styles.note}>{t('sentGame.send.who.fixed')}</p>
        </div>
      </main>
      <Footer>
        <button
          type="button"
          className={styles.primary}
          disabled={missing !== undefined}
          onClick={() => dispatch({ type: 'next' })}
        >
          {missing === 'nickname'
            ? t('sentGame.send.who.missingNickname')
            : missing === 'member'
              ? t('sentGame.send.who.missingMember')
              : t('sentGame.send.next')}
        </button>
      </Footer>
      {pickingAvatar && (
        <AvatarPickerSheet
          current={wizard.avatar}
          taken={[]}
          onChoose={(avatar) => dispatch({ type: 'avatar', avatar })}
          onClose={() => setPickingAvatar(false)}
        />
      )}
    </>
  );
}

/** «¿Qué ambiente queréis?»: as creating a room, with what the group is too small for locked. */
function AmbienceStep({ wizard, dispatch }: StepProps) {
  const { t } = useTranslation();
  const underEighteen = useUnderEighteen();
  const people = peopleOf(wizard);
  return (
    <>
      <main className={styles.main} tabIndex={0}>
        <Intro
          title={t('sentGame.send.ambience.title')}
          lead={t('sentGame.send.ambience.lead', { count: SENT_GAME_DILEMMAS })}
        />
        <fieldset className={form.choice}>
          <legend className={settingsStyles.hidden}>{t('createRoom.ambience')}</legend>
          <div className={form.ambiences}>
            {AMBIENCES.map((ambience) => {
              const few = !fitsPeople(ambience, people);
              const minor = underEighteen && isForAdults(ambience);
              const locked = few || minor;
              return (
                <label key={ambience} className={form.ambience} data-locked={locked || undefined}>
                  <input
                    className={form.radio}
                    type="radio"
                    name="ambience"
                    value={ambience}
                    disabled={locked}
                    checked={wizard.ambience === ambience}
                    onChange={() => dispatch({ type: 'ambience', ambience })}
                  />
                  <span className={form.ambienceIcon}>
                    <Icon name={locked ? 'lock' : AMBIENCE_ICONS[ambience]} size={22} />
                  </span>
                  <span className={form.ambienceText}>
                    <span className={form.ambienceHead}>
                      <span className={form.ambienceName}>{t(`ambience.${ambience}.name`)}</span>
                      <VariantBadges variant={variantOf(ambience)} withAnonymous off={locked} />
                    </span>
                    <span>{t(`ambience.${ambience}.line`)}</span>
                    <span className={form.ambienceNote}>
                      {few
                        ? t('sentGame.send.ambience.needs', { count: 3 })
                        : minor
                          ? t('ambience.onlyAdults')
                          : t(`ambience.${ambience}.example`)}
                    </span>
                  </span>
                  {!locked && (
                    <span className={form.ambienceMark}>
                      <Icon
                        name={wizard.ambience === ambience ? 'checkCircle' : 'radioUnchecked'}
                      />
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>
        {wizard.ambience === 'no-filter' && (
          <p className={styles.note}>{t('sentGame.send.ambience.anonymous')}</p>
        )}
      </main>
      <Footer>
        <button
          type="button"
          className={styles.primary}
          disabled={wizard.ambience === undefined}
          onClick={() => dispatch({ type: 'next' })}
        >
          {wizard.ambience === undefined
            ? t('sentGame.send.ambience.missing')
            : t('sentGame.send.next')}
        </button>
      </Footer>
    </>
  );
}

/** The rounds of the ambience, the first with the dilemma of a result if the steps came with one. */
function withDilemmaFirst(
  rounds: readonly DraftRound[],
  dilemma: ResultDilemma | undefined,
): DraftRound[] {
  if (!dilemma) return [...rounds];
  const [first, ...rest] = rounds;
  const specific: DraftRound = {
    key: first?.key ?? -1,
    id: undefined,
    origin: 'specific',
    dilemma: { dilemmaId: dilemma.dilemmaId, text: dilemma.text },
  };
  return [specific, ...rest];
}

/** The rounds as a sent game takes them; none of them a specific round without its dilemma. */
function sentRoundsOf(rounds: readonly DraftRound[]): SentRound[] {
  return rounds.flatMap((round): SentRound[] =>
    round.origin === 'random'
      ? [
          {
            origin: 'random' as const,
            categories: round.categories && [...round.categories],
            content: round.content,
          },
        ]
      : round.origin === 'specific' && round.dilemma
        ? [{ origin: 'specific' as const, dilemmaId: round.dilemma.dilemmaId }]
        : [],
  );
}

/**
 * «Ajustes de la partida»: the settings of a room, with the deadline instead of the time per
 * dilemma and without rounds of the players. Untouched, the game plays the ambience as it is.
 */
function SettingsStep({
  wizard,
  ambience,
  dispatch,
  onCopied,
}: StepProps & { readonly ambience: AmbienceDto; readonly onCopied: () => void }) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const underEighteen = useUnderEighteen();
  const { withAccess, accessCodeScreen } = useAccessGate();
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const people = peopleOf(wizard);
  const language = deviceLanguage(i18n);
  // When the step opened: the deadline it shows counts from then, not from each render.
  const [openedAt] = useState(() => Date.now());
  const preset = AMBIENCE_SETTINGS[ambience];
  const [initial] = useState(() => ({
    settings: {
      variant: preset.variant,
      adultsOnly: preset.adultsOnly,
      compromisingDilemmas: preset.compromisingDilemmas,
      newDilemmas: true,
      deadlineHours: 72 as DeadlineHoursDto,
      predictions: (people >= MEMBERS_TO_PREDICT_THREE_PER_DILEMMA
        ? 'three-per-dilemma'
        : 'everyone') as SentGamePredictionsDto,
    },
    rounds: withDilemmaFirst(presetRounds(preset.rounds), wizard.dilemma),
  }));
  const sourceFor = useCallback(
    (settings: SentSettings): DilemmaSource => ({
      key: `${language}|${settings.adultsOnly}|${settings.compromisingDilemmas}`,
      search: (criteria) =>
        api.searchDilemmasToSend({
          language,
          adultsOnly: settings.adultsOnly,
          compromising: settings.compromisingDilemmas,
          ...criteria,
        }),
    }),
    [api, language],
  );

  const send = async ({ settings, rounds, ambience: shown }: EditedSettings<SentSettings>) => {
    const { deadlineHours, predictions, ...play } = settings;
    // Untouched, the server plays the ambience as it sets it: never with the dilemma of a result.
    const asTheAmbience = shown === ambience && play.newDilemmas && wizard.dilemma === undefined;
    const [first] = sentRoundsOf(rounds);
    const fromDilemma =
      wizard.dilemma && first?.origin === 'specific' && first.dilemmaId === wizard.dilemma.dilemmaId
        ? wizard.dilemma.from
        : undefined;
    const request: SendGameRequestDto = {
      nickname: wizard.nickname.trim(),
      avatar: wizard.avatar,
      members: [...wizard.members],
      ...(wizard.name.trim() && { name: wizard.name.trim() }),
      ambience,
      deadlineHours,
      predictions: play.variant === 'nominal' ? predictions : 'everyone',
      deadlineText: deadlineTextOf(deadlineHours, t, i18n.language),
      dilemmaLanguage: language,
      playedDilemmaIds: playedDilemmas(),
      ...(wizard.fromAnother && { fromAnother: true }),
      // Only while the first round still plays the dilemma of the result.
      ...(fromDilemma && { fromDilemma }),
      ...(!asTheAmbience && { settings: { ...play, rounds: sentRoundsOf(rounds) } }),
    };
    setSending(true);
    setError(undefined);
    try {
      const sent = await withAccess(() => api.sendGame(request));
      if (!sent) return;
      rememberNickname(request.nickname);
      dispatch({
        type: 'sent',
        ...sent,
        ambience: shown,
        dilemmaCount: sentRoundsOf(rounds).length,
      });
      const parts = whenPartsOf(new Date(sent.deadlineAt), new Date(), i18n.language);
      const invite = inviteOf(t, request.nickname, request.name, parts);
      const shared = await shareWithLink(
        play.adultsOnly ? `${invite} · ${t('sentGame.share.adultsOnly')}` : invite,
        sentGameLink(sent.sentGameId),
      );
      if (shared === 'copied') onCopied();
    } catch (failure) {
      setError(codeOf(failure));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <SettingsEditor<SentSettings>
        settings={initial.settings}
        ambience={ambience}
        rounds={initial.rounds}
        ambiences={AMBIENCE_SETTINGS}
        origins={SENT_GAME_ORIGINS}
        maximumRounds={MAXIMUM_SENT_GAME_DILEMMAS}
        adultsLocked={underEighteen ? t('ambience.onlyAdults') : undefined}
        anonymousLocked={people < 3 ? t('sentGame.send.settings.fewPeople', { people }) : undefined}
        sourceFor={sourceFor}
        texts={{
          ambienceHint: t('sentGame.send.settings.ambienceHint', { count: SENT_GAME_DILEMMAS }),
          roundsHint: t('sentGame.send.settings.roundsHint'),
          compromisingHint: t('sentGame.send.settings.compromisingHint'),
          compromisingOnlyAnonymous: t('sentGame.send.settings.compromisingOnlyAnonymous'),
          pickHint: t('sentGame.send.settings.pickHint'),
        }}
        contentClassName={`${styles.main} ${styles.scrolls} ${settingsStyles.content}`}
        intro={<Intro title={t('settings.title')} lead={t('sentGame.send.settings.lead')} />}
        afterReveal={(settings, change) =>
          settings.variant === 'nominal' && (
            <fieldset className={settingsStyles.group}>
              <legend className={settingsStyles.legend}>
                {t('sentGame.send.settings.predictions.label')}
              </legend>
              <div className={settingsStyles.segmented}>
                {PREDICTIONS.map((predictions) => (
                  <label key={predictions} className={settingsStyles.segment}>
                    <input
                      type="radio"
                      name="predictions"
                      checked={settings.predictions === predictions}
                      onChange={() => change({ predictions })}
                    />
                    {t(`sentGame.send.settings.predictions.${predictions}`)}
                  </label>
                ))}
              </div>
              <span className={sheet.hint}>{t('sentGame.send.settings.predictions.hint')}</span>
            </fieldset>
          )
        }
        timing={(settings, change) => (
          <fieldset className={settingsStyles.group}>
            <legend className={settingsStyles.legend}>
              {t('sentGame.send.settings.deadline')}
            </legend>
            <div className={`${settingsStyles.options} ${styles.threeOptions}`}>
              {DEADLINES.map((deadlineHours) => (
                <label key={deadlineHours} className={settingsStyles.option}>
                  <input
                    type="radio"
                    name="deadline"
                    checked={settings.deadlineHours === deadlineHours}
                    onChange={() => change({ deadlineHours })}
                  />
                  {t(`sentGame.send.settings.deadlines.${deadlineHours}`)}
                </label>
              ))}
            </div>
            <span className={sheet.hint}>
              {t('sentGame.send.settings.deadlineHint', {
                when: whenOf(
                  new Date(openedAt + settings.deadlineHours * HOUR_MS),
                  new Date(openedAt),
                  t,
                  i18n.language,
                ),
              })}
            </span>
          </fieldset>
        )}
      >
        {(edited) => (
          <Footer>
            {error && (
              <p role="alert" className={styles.error}>
                {t(`roomErrors.${error}`, { defaultValue: t('roomErrors.unknown') })}
              </p>
            )}
            <button
              type="button"
              className={styles.primary}
              disabled={edited.unfilled !== undefined || sending}
              onClick={() => void send(edited)}
            >
              {sending ? (
                t('sentGame.send.settings.sending')
              ) : edited.unfilled !== undefined ? (
                t('settings.rounds.unfilled', { number: edited.unfilled })
              ) : (
                <>
                  <Icon name="forum" size={20} />
                  {t('sentGame.send.settings.submit')}
                </>
              )}
            </button>
          </Footer>
        )}
      </SettingsEditor>
      {accessCodeScreen}
    </>
  );
}

/** «Ahora vota tú»: sent, the sender votes it first, or shares the link again. */
function SentScreen({
  wizard,
  sent,
  copied,
  onCopied,
  onHome,
}: {
  readonly wizard: SendWizard;
  readonly sent: Sent;
  /** The link went to the clipboard, there being no share sheet. */
  readonly copied: boolean;
  readonly onCopied: () => void;
  readonly onHome: () => void;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const api = useRoomApi();
  const { sentGameId, deadlineAt } = sent;
  const [now] = useState(() => new Date());
  // The group as the room server made it, with the avatars it gave each one: they come once asked.
  const [game, setGame] = useState<SentGameDto>();
  const language = deviceLanguage(i18n);
  // From the menu, as on every screen of the game before its result: only the sender manages it.
  const [managing, setManaging] = useState(false);
  const [confirming, setConfirming] = useState<
    | { readonly kind: 'take-out'; readonly member: SentGameDto['members'][number] }
    | { readonly kind: 'close-now' }
  >();
  const [failed, setFailed] = useState(false);
  const reload = useCallback(
    () =>
      api.sentGame(sentGameId, language).then(
        (found) => found,
        () => undefined,
      ),
    [api, sentGameId, language],
  );
  useEffect(() => {
    let active = true;
    void reload().then((found) => {
      if (active && found) setGame(found);
    });
    return () => {
      active = false;
    };
  }, [reload]);
  const link = sentGameLink(sentGameId);
  const deadline = new Date(deadlineAt);
  const parts = whenPartsOf(deadline, now, i18n.language);
  const name = wizard.name.trim() || undefined;
  const invite = inviteOf(t, wizard.nickname, name, parts);
  const share = () =>
    shareWithLink(invite, link).then((shared) => {
      if (shared === 'copied') onCopied();
      return shared;
    });
  return (
    <StatusScreen
      header={
        <SentStatusHeader
          eyebrow={eyebrowOf(
            {
              name: name ?? null,
              sender: wizard.nickname,
              ambience: sent.ambience,
              dilemmaCount: sent.dilemmaCount,
            },
            t,
          )}
          closing={closingOf(deadline, now, t, i18n.language)}
          onHome={onHome}
          menu={
            <GameMenu
              onShareLink={share}
              onManage={
                game && !game.closed
                  ? () =>
                      // How each one is doing now, not when the screen opened.
                      void reload().then((found) => {
                        if (found) setGame(found);
                        if (found?.closed) void navigate(sentGamePath(sentGameId));
                        else setManaging(true);
                      })
                  : undefined
              }
              onHome={onHome}
            />
          }
        />
      }
      title={t('sentGame.sent.title')}
      text={t('sentGame.sent.text', { when: whenOf(deadline, now, t, i18n.language) })}
      footer={
        <>
          <StatusAction
            kind="primary"
            label={t('sentGame.sent.vote')}
            onClick={() => void navigate(sentGamePath(sentGameId))}
          />
          <StatusAction
            kind="secondary"
            icon="iosShare"
            label={copied ? t('gameMenu.copied') : t('gameMenu.share')}
            link={link}
            onClick={() => void share()}
          />
        </>
      }
    >
      {game && <SentPeople members={game.members} youId={game.sender.memberId} withDone={false} />}
      {failed && <FailedNotice onDismiss={() => setFailed(false)} />}
      {managing && game && (
        <ManageSheet
          game={game}
          onTakeOut={(member) => {
            setManaging(false);
            setConfirming({ kind: 'take-out', member });
          }}
          onCloseNow={() => {
            setManaging(false);
            setConfirming({ kind: 'close-now' });
          }}
          onClose={() => setManaging(false)}
        />
      )}
      {confirming?.kind === 'take-out' && (
        <TakeOutDialog
          member={confirming.member}
          onConfirm={() => {
            setConfirming(undefined);
            void api
              .takeOut(sentGameId, confirming.member.memberId)
              .then(reload, () => {
                setFailed(true);
                return reload();
              })
              .then((found) => found && setGame(found));
          }}
          onClose={() => setConfirming(undefined)}
        />
      )}
      {confirming?.kind === 'close-now' && game && (
        <CloseNowDialog
          game={game}
          onConfirm={() => {
            setConfirming(undefined);
            void api.closeNow(sentGameId).then(
              () => navigate(sentGamePath(sentGameId)),
              () => setFailed(true),
            );
          }}
          onClose={() => setConfirming(undefined)}
        />
      )}
    </StatusScreen>
  );
}

/** The message to the group: who sends it, its name if it has one, and when it closes. */
function inviteOf(
  t: TFunction,
  sender: string,
  name: string | undefined,
  parts: WhenParts,
): string {
  return name
    ? t(`sentGame.share.inviteNamed_${parts.kind}`, { sender, name, ...parts })
    : t(`sentGame.share.invite_${parts.kind}`, { sender, ...parts });
}
