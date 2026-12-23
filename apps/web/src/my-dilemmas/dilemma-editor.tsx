import {
  GAP_MARKER,
  MAXIMUM_OPTION_LENGTH,
  MAXIMUM_QUESTION_LENGTH,
  type FilterReasonDto,
  type MyDilemmaResponseDto,
  type PreviewDilemmaResponseDto,
} from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';
import { Icon, type IconName } from '../components/icon.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { AskSheet } from './ask-sheet.tsx';
import { CreatorBlocked, useCreatorBlock } from './creator-blocked.tsx';
import {
  editable,
  type Failure,
  failureOf,
  gapToken,
  isCreatorBlocked,
  languageName,
  type SavedDilemma,
  stored,
} from './my-dilemmas.ts';
import { filterReasons, ReasonsSheet } from './reasons-sheet.tsx';
import sheet from '../lobby/sheet.module.css';
import styles from './my-dilemmas.module.css';

const MINIMUM_OPTIONS = 2;
const MAXIMUM_OPTIONS = 4;

interface DilemmaEditorProps {
  /** The dilemma to edit, by its id; none to create one. */
  readonly editing?: string | undefined;
  /** The number of the round it is created for, from the lobby. */
  readonly round?: number | undefined;
  /** Whether it opens in a sheet over the screen it comes from, as in the lobby, and not as one. */
  readonly inSheet?: boolean;
  readonly onBack: () => void;
  /** Once saved: approved, or in review when the filter had doubts. */
  readonly onSaved: (saved: SavedDilemma) => void;
}

/** The sheet the form is in, if any: how to close it, and what the form does when it is closed. */
interface EditorSheet {
  readonly close: () => void;
  readonly leaveWith: (leave: (() => void) | undefined) => void;
}

const InSheet = createContext<EditorSheet | undefined>(undefined);

/**
 * Creating a dilemma, or editing one of the player's: the question and its options, the review of
 * the automatic filter, and the preview with what the app made of it before it is saved.
 */
export function DilemmaEditor({ inSheet = false, ...props }: DilemmaEditorProps) {
  const { t } = useTranslation();
  // While the form is open, closing the sheet asks it, as its way back, before losing what it has.
  const leaving = useRef<(() => void) | undefined>(undefined);
  if (!inSheet) return <EditorContent {...props} />;
  const editorSheet: EditorSheet = {
    close: () => (leaving.current ?? props.onBack)(),
    leaveWith: (leave) => {
      leaving.current = leave;
    },
  };
  return (
    <Dialog.Root open onOpenChange={(open) => !open && editorSheet.close()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={styles.sheet} aria-describedby={undefined}>
          <div aria-hidden="true" className={sheet.handle} />
          {/* The sheet keeps its name while each step heads itself. */}
          <Dialog.Title asChild>
            <span className={styles.hidden}>
              {props.editing === undefined
                ? t('myDilemmas.editor.newTitle')
                : t('myDilemmas.editor.editTitle')}
            </span>
          </Dialog.Title>
          <InSheet value={editorSheet}>
            <EditorContent {...props} />
          </InSheet>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The form of a new dilemma, or that of the one edited once the room server gives it. */
function EditorContent({ editing, round, onBack, onSaved }: Omit<DilemmaEditorProps, 'inSheet'>) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const language = deviceLanguage(i18n);
  const [loaded, setLoaded] = useState<
    { readonly id: string; readonly dilemma: MyDilemmaResponseDto | 'failed' } | undefined
  >(undefined);

  useEffect(() => {
    if (editing === undefined) return;
    let current = true;
    api.myDilemma(editing, language).then(
      (dilemma) => current && setLoaded({ id: editing, dilemma }),
      () => current && setLoaded({ id: editing, dilemma: 'failed' }),
    );
    return () => {
      current = false;
    };
  }, [api, editing, language]);

  const { block, ask: askWhy } = useCreatorBlock();
  const inSheet = useContext(InSheet);
  if (block) return <CreatorBlocked block={block} onClose={inSheet?.close} />;

  if (editing === undefined) {
    return <EditorFlow round={round} onBack={onBack} onSaved={onSaved} onBlocked={askWhy} />;
  }
  if (loaded?.id !== editing) {
    return (
      <>
        <EditorHeader title={t('myDilemmas.editor.editTitle')} round={round} onBack={onBack} />
        <main className={styles.main} aria-busy="true" />
      </>
    );
  }
  if (loaded.dilemma === 'failed') {
    return (
      <>
        <EditorHeader title={t('myDilemmas.editor.editTitle')} round={round} onBack={onBack} />
        <main className={styles.main}>
          <p role="alert" className={styles.status} data-tone="alert">
            <Icon name="block" size={20} />
            {t('myDilemmas.editor.loadFailed')}
          </p>
        </main>
      </>
    );
  }
  return (
    <EditorFlow
      edited={loaded.dilemma}
      round={round}
      onBack={onBack}
      onSaved={onSaved}
      onBlocked={askWhy}
    />
  );
}

/** An option as the player edits it: the one it was, by its id, or a new one. */
interface DraftOption {
  readonly id?: string | undefined;
  readonly text: string;
}

interface Draft {
  readonly question: string;
  readonly options: readonly DraftOption[];
}

/** The words the filter found naming a real person, while the draft still has them. */
function namedPersonIn(reasons: readonly FilterReasonDto[], draft: Draft): string | undefined {
  const named = reasons.find(({ rule }) => rule === 'identifiable-real-person')?.named;
  const written = [draft.question, ...draft.options.map(({ text }) => text)];
  return named && written.some((part) => part.includes(named)) ? named : undefined;
}

/** What the form and the preview say of each failure. */
const FAILURE_TEXTS = {
  'daily-limit': { form: 'myDilemmas.editor.dailyLimit', preview: 'myDilemmas.editor.dailyLimit' },
  unavailable: { form: 'myDilemmas.editor.unavailable', preview: 'myDilemmas.editor.unavailable' },
  failed: { form: 'myDilemmas.editor.failed', preview: 'myDilemmas.preview.saveFailed' },
} as const satisfies Record<Failure, { readonly form: string; readonly preview: string }>;

/** Why the form is back with something to say above it. */
type Notice =
  | { readonly kind: 'rejected'; readonly reasons: readonly FilterReasonDto[] }
  | { readonly kind: 'minor' }
  | { readonly kind: 'failed'; readonly failure: Failure };

/** The draft as the player wrote it and with its spelling corrected, and which one the preview shows. */
interface Spelling {
  readonly written: Draft;
  readonly corrected: Draft;
  readonly undone: boolean;
}

type Step =
  | { readonly step: 'form'; readonly notice?: Notice | undefined }
  | { readonly step: 'checking' }
  | {
      readonly step: 'preview';
      readonly preview: PreviewDilemmaResponseDto;
      readonly spelling: Spelling | undefined;
      readonly saving: boolean;
      readonly failure: Failure | undefined;
    };

interface EditorFlowProps {
  /** The dilemma edited, as the room server keeps it; none for a new one. */
  readonly edited?: MyDilemmaResponseDto | undefined;
  readonly round: number | undefined;
  readonly onBack: () => void;
  readonly onSaved: (saved: SavedDilemma) => void;
  /** The room server refused it: the curation team blocked the player from creating dilemmas. */
  readonly onBlocked: () => void;
}

/** The form, its review and the preview, from what the dilemma was, if it was anything. */
function EditorFlow({ edited, round, onBack, onSaved, onBlocked }: EditorFlowProps) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const language = deviceLanguage(i18n);
  const someone = t('pickDilemmas.someone');
  // The version the player edits: the changes in review, if any, as the last they wrote.
  const base = edited?.changesInReview ?? edited;
  const [initial] = useState<Draft>(() =>
    base
      ? {
          question: editable(base.text, someone),
          options: base.options.map(({ id, text }) => ({ id, text: editable(text, someone) })),
        }
      : { question: '', options: [{ text: '' }, { text: '' }] },
  );
  const [draft, setDraft] = useState<Draft>(initial);
  const [step, setStep] = useState<Step>({ step: 'form' });
  const [leaving, setLeaving] = useState(false);
  const [reasonsOpen, setReasonsOpen] = useState(false);
  // Of a public dilemma, whether it asks before saving, since the new version leaves the catalog.
  const [confirming, setConfirming] = useState(false);
  // Each review answers only the last one asked: going back while it checks drops it.
  const asked = useRef(0);

  const unchanged =
    edited !== undefined &&
    draft.question.trim() === initial.question.trim() &&
    draft.options.length === initial.options.length &&
    draft.options.every(
      (option, index) => option.text.trim() === initial.options[index]?.text.trim(),
    );
  const changed = !unchanged && (edited !== undefined || draft.question.trim() !== '');

  const request = () => ({
    text: stored(draft.question.trim(), someone),
    options: draft.options.map(({ text }) => stored(text.trim(), someone)),
    language,
  });

  const review = () => {
    const ask = (asked.current += 1);
    setStep({ step: 'checking' });
    api.previewMyDilemma(request()).then(
      (preview) => {
        if (ask !== asked.current) return;
        if (preview.verdict === 'rejected') {
          setStep({ step: 'form', notice: { kind: 'rejected', reasons: preview.reasons } });
        } else if (preview.adultsOnlyForAMinor) {
          setStep({ step: 'form', notice: { kind: 'minor' } });
        } else {
          const { corrected } = preview;
          // The preview shows the dilemma corrected, the same options by their ids.
          const spelling: Spelling | undefined = corrected
            ? {
                written: draft,
                corrected: {
                  question: editable(corrected.text, someone),
                  options: draft.options.map((option, index) => ({
                    ...option,
                    text: editable(corrected.options[index] ?? option.text, someone),
                  })),
                },
                undone: false,
              }
            : undefined;
          if (spelling) setDraft(spelling.corrected);
          setStep({ step: 'preview', preview, spelling, saving: false, failure: undefined });
        }
      },
      (error: unknown) => {
        if (ask !== asked.current) return;
        if (isCreatorBlocked(error)) onBlocked();
        setStep({ step: 'form', notice: { kind: 'failed', failure: failureOf(error) } });
      },
    );
  };

  /** Shows the dilemma as the player wrote it, or corrected again. */
  const undoSpelling = (spelling: Spelling, undone: boolean) => {
    if (step.step !== 'preview') return;
    setDraft(undone ? spelling.written : spelling.corrected);
    setStep({ ...step, spelling: { ...spelling, undone }, failure: undefined });
  };

  const save = (shown: Extract<Step, { step: 'preview' }>) => {
    setStep({ ...shown, saving: true, failure: undefined });
    const { text, options } = request();
    const body = {
      text,
      options: draft.options.map(({ id }, index) => ({
        ...(id !== undefined && { id }),
        text: options[index] ?? '',
      })),
      language,
    };
    (edited ? api.changeMyDilemma(edited.dilemmaId, body) : api.createMyDilemma(body)).then(
      (result) => {
        setConfirming(false);
        if (result.result === 'saved') onSaved(result);
        else setStep({ step: 'form', notice: { kind: 'rejected', reasons: result.reasons } });
      },
      (error: unknown) => {
        setConfirming(false);
        if (isCreatorBlocked(error)) onBlocked();
        setStep({ ...shown, saving: false, failure: failureOf(error) });
      },
    );
  };

  const leave = () => (changed ? setLeaving(true) : onBack());
  const back = () => {
    if (step.step === 'preview') {
      setStep({ step: 'form' });
    } else if (step.step === 'checking') {
      asked.current += 1;
      setStep({ step: 'form' });
    } else {
      leave();
    }
  };
  // Closed from its sheet at any step, it asks the same before losing what the player wrote.
  const inSheet = useContext(InSheet);
  useEffect(() => {
    inSheet?.leaveWith(leave);
    return () => inSheet?.leaveWith(undefined);
  });

  const title = edited ? t('myDilemmas.editor.editTitle') : t('myDilemmas.editor.newTitle');

  return (
    <>
      {step.step === 'preview' ? (
        <Preview
          draft={draft}
          preview={step.preview}
          spelling={step.spelling}
          edited={edited}
          round={round}
          saving={step.saving}
          failure={step.failure}
          onBack={back}
          onUndoSpelling={(undone) => step.spelling && undoSpelling(step.spelling, undone)}
          onSave={() => (edited?.visibility === 'public' ? setConfirming(true) : save(step))}
        />
      ) : (
        <Form
          title={title}
          round={round}
          draft={draft}
          editing={edited}
          notice={step.step === 'form' ? step.notice : undefined}
          checking={step.step === 'checking'}
          unchanged={unchanged}
          onChange={setDraft}
          onBack={back}
          onReview={review}
          onReasons={() => setReasonsOpen(true)}
        />
      )}
      {confirming && step.step === 'preview' && (
        <AskSheet
          title={t('myDilemmas.editor.publicTitle')}
          confirm={t('myDilemmas.preview.saveChanges')}
          busy={step.saving ? t('myDilemmas.preview.saveChanges') : undefined}
          onConfirm={() => save(step)}
          cancel={t('myDilemmas.editor.discardCancel')}
          onClose={() => setConfirming(false)}
        >
          <p className={styles.askText}>{t('myDilemmas.editor.publicText')}</p>
        </AskSheet>
      )}
      {reasonsOpen && step.step === 'form' && step.notice?.kind === 'rejected' && (
        <ReasonsSheet
          decidedBy="filter"
          reasons={filterReasons(step.notice.reasons)}
          onClose={() => setReasonsOpen(false)}
        />
      )}
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title={t('myDilemmas.editor.discardTitle')}
        text={t('myDilemmas.editor.discardText')}
        confirm={t('myDilemmas.editor.discardConfirm')}
        onConfirm={() => {
          setLeaving(false);
          onBack();
        }}
        cancel={t('myDilemmas.editor.discardCancel')}
      />
    </>
  );
}

interface EditorHeaderProps {
  readonly title: string;
  readonly round: number | undefined;
  readonly onBack: () => void;
}

/**
 * The way back and the title, with the round above it when it comes from one; in a sheet, the title
 * and the X that closes it.
 */
function EditorHeader({ title, round, onBack }: EditorHeaderProps) {
  const { t } = useTranslation();
  const inSheet = useContext(InSheet);
  const headings = (
    <div className={styles.headings}>
      {round !== undefined && (
        <span className={styles.round}>{t('myDilemmas.editor.round', { number: round })}</span>
      )}
      <h1 className={inSheet ? styles.sheetTitle : styles.manageTitle}>{title}</h1>
    </div>
  );
  if (inSheet) {
    return (
      <header className={styles.sheetTop}>
        {headings}
        <button
          type="button"
          className={sheet.close}
          aria-label={t('myDilemmas.editor.close')}
          onClick={inSheet.close}
        >
          <Icon name="close" />
        </button>
      </header>
    );
  }
  return (
    <header className={styles.header}>
      <button
        type="button"
        className={styles.back}
        aria-label={t('myDilemmas.back')}
        onClick={onBack}
      >
        <Icon name="arrowBack" />
      </button>
      {headings}
    </header>
  );
}

interface FormProps {
  readonly title: string;
  readonly round: number | undefined;
  readonly draft: Draft;
  readonly editing: MyDilemmaResponseDto | undefined;
  readonly notice: Notice | undefined;
  readonly checking: boolean;
  readonly unchanged: boolean;
  readonly onChange: (draft: Draft) => void;
  readonly onBack: () => void;
  readonly onReview: () => void;
  readonly onReasons: () => void;
}

/** The question, with the gap «alguien del grupo» at hand, and from 2 to 4 options. */
function Form({
  title,
  round,
  draft,
  editing,
  notice,
  checking,
  unchanged,
  onChange,
  onBack,
  onReview,
  onReasons,
}: FormProps) {
  const { t } = useTranslation();
  const questionId = useId();
  const optionsId = useId();
  const question = useRef<HTMLTextAreaElement>(null);
  const someone = t('pickDilemmas.someone');
  const token = gapToken(someone);
  const ready =
    draft.question.trim() !== '' && draft.options.every(({ text }) => text.trim() !== '');
  // The gap counts as its marker for the room server, whatever its length on screen.
  const gaps = draft.question.split(token).length - 1;
  const maximum = MAXIMUM_QUESTION_LENGTH + gaps * (token.length - GAP_MARKER.length);

  const insertGap = () => {
    const field = question.current;
    const start = field?.selectionStart ?? draft.question.length;
    const end = field?.selectionEnd ?? draft.question.length;
    onChange({
      ...draft,
      question: `${draft.question.slice(0, start)}${token}${draft.question.slice(end)}`,
    });
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const reasons = notice?.kind === 'rejected' ? notice.reasons : [];
  const named = namedPersonIn(reasons, draft);
  // The person named is said next to the question; the alert keeps the rest of the reasons.
  const otherReasons = reasons.filter(({ rule }) => rule !== 'identifiable-real-person' || !named);

  const putTheGapFor = (words: string) =>
    onChange({
      question: draft.question.replaceAll(words, token),
      options: draft.options.map((option) => ({
        ...option,
        text: option.text.replaceAll(words, token),
      })),
    });

  const optionAt = (index: number, text: string) =>
    onChange({
      ...draft,
      options: draft.options.map((option, at) => (at === index ? { ...option, text } : option)),
    });

  return (
    <>
      <EditorHeader title={title} round={round} onBack={onBack} />
      <main className={styles.main}>
        {otherReasons.length > 0 && (
          <div role="alert" className={styles.status} data-tone="alert">
            <Icon name="block" size={20} />
            <span className={styles.statusText}>
              <span>
                <strong>
                  {editing
                    ? t('myDilemmas.editor.rejectedChangesTitle')
                    : t('myDilemmas.editor.rejectedTitle')}
                </strong>{' '}
                {otherReasons.map(({ rule }) => t(`myDilemmas.reasons.rules.${rule}`)).join(' ')}{' '}
                {editing
                  ? t('myDilemmas.editor.rejectedKeep')
                  : t('myDilemmas.editor.rejectedChange')}
              </span>
              <button type="button" className={styles.link} onClick={onReasons}>
                {t('myDilemmas.editor.reasonsLink')}
              </button>
            </span>
          </div>
        )}
        {notice?.kind === 'minor' && (
          <p role="alert" className={styles.status} data-tone="alert">
            <Icon name="adultsOnly" size={20} />
            {t('myDilemmas.editor.minor')}
          </p>
        )}
        {notice?.kind === 'failed' && (
          <p role="alert" className={styles.status} data-tone="alert">
            <Icon name="info" size={20} />
            {t(FAILURE_TEXTS[notice.failure].form)}
          </p>
        )}
        {editing && (
          <p className={styles.status}>
            <Icon name="history" size={20} />
            <span>
              {t('myDilemmas.editor.editInfo')}
              {editing.statistics.games > 0 && ` ${t('myDilemmas.editor.editPlayed')}`}
            </span>
          </p>
        )}
        <div className={styles.field}>
          <label htmlFor={questionId} className={styles.label}>
            {t('myDilemmas.editor.question')}
          </label>
          <textarea
            id={questionId}
            ref={question}
            className={styles.textarea}
            maxLength={maximum}
            placeholder={t('myDilemmas.editor.questionPlaceholder')}
            value={draft.question}
            onChange={(event) => onChange({ ...draft, question: event.target.value })}
          />
          {named ? (
            <div role="status" className={styles.named}>
              <span className={styles.namedText}>
                <Icon name="personAlert" size={20} />
                <span>{t('myDilemmas.editor.named', { named, someone })}</span>
              </span>
              <span className={styles.namedActions}>
                <button type="button" className={styles.insert} onClick={() => putTheGapFor(named)}>
                  <Icon name="personAdd" size={18} />
                  {t('myDilemmas.editor.useGap', { someone })}
                </button>
                <button type="button" className={styles.link} onClick={onReasons}>
                  {t('myDilemmas.editor.reasonsLink')}
                </button>
              </span>
            </div>
          ) : (
            <button type="button" className={styles.insert} onClick={insertGap}>
              <Icon name="personAdd" size={18} />
              {t('myDilemmas.editor.insertGap', { someone })}
            </button>
          )}
        </div>
        <ul className={styles.tips}>
          <li className={styles.tip}>
            <Icon name="balance" size={18} />
            {t('myDilemmas.editor.tipBalance')}
          </li>
          <li className={styles.tip}>
            <Icon name="personOff" size={18} />
            {t('myDilemmas.editor.tipRealPeople', { someone })}
          </li>
          <li className={styles.tip}>
            <Icon name="sell" size={18} />
            {t('myDilemmas.editor.tipTranslate')}
          </li>
        </ul>
        <fieldset className={styles.field} aria-describedby={optionsId}>
          <legend className={styles.label}>{t('myDilemmas.editor.options')}</legend>
          {draft.options.map((option, index) => {
            const number = index + 1;
            return (
              <div key={index} className={styles.optionRow}>
                <input
                  className={styles.input}
                  aria-label={t('myDilemmas.editor.optionPlaceholder', { number })}
                  placeholder={t('myDilemmas.editor.optionPlaceholder', { number })}
                  maxLength={MAXIMUM_OPTION_LENGTH}
                  value={option.text}
                  onChange={(event) => optionAt(index, event.target.value)}
                />
                {draft.options.length > MINIMUM_OPTIONS && (
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label={t('myDilemmas.editor.removeOption', { number })}
                    onClick={() =>
                      onChange({ ...draft, options: draft.options.filter((_, at) => at !== index) })
                    }
                  >
                    <Icon name="close" size={20} />
                  </button>
                )}
              </div>
            );
          })}
          {draft.options.length < MAXIMUM_OPTIONS && (
            <button
              type="button"
              className={styles.add}
              onClick={() => onChange({ ...draft, options: [...draft.options, { text: '' }] })}
            >
              <Icon name="add" size={20} />
              {t('myDilemmas.editor.addOption')}
            </button>
          )}
          <p id={optionsId} className={styles.caption}>
            {t('myDilemmas.editor.optionsHint')}
          </p>
        </fieldset>
      </main>
      <footer className={styles.footer}>
        <button
          type="button"
          className={styles.primary}
          disabled={checking || !ready || unchanged}
          onClick={onReview}
        >
          {checking && (
            <span className={styles.spin}>
              <Icon name="progressActivity" size={20} />
            </span>
          )}
          {checking
            ? editing
              ? t('myDilemmas.editor.checkingChanges')
              : t('myDilemmas.editor.checking')
            : !ready
              ? t('myDilemmas.editor.incomplete')
              : unchanged
                ? t('myDilemmas.editor.unchanged')
                : t('myDilemmas.editor.preview')}
        </button>
      </footer>
    </>
  );
}

/** The colour of an option by its position, as the game paints a pair or a list. */
export function optionColor(index: number, count: number): string {
  return count === 2
    ? `var(--color-option-${index === 0 ? 'a' : 'b'})`
    : `var(--color-option-${index + 1})`;
}

interface PreviewProps {
  readonly draft: Draft;
  readonly preview: PreviewDilemmaResponseDto;
  readonly spelling: Spelling | undefined;
  readonly edited: MyDilemmaResponseDto | undefined;
  readonly round: number | undefined;
  readonly saving: boolean;
  readonly failure: Failure | undefined;
  readonly onBack: () => void;
  /** Shows it as the player wrote it (true) or corrected again (false). */
  readonly onUndoSpelling: (undone: boolean) => void;
  readonly onSave: () => void;
}

/**
 * The dilemma as the players will see it, with its spelling corrected if the filter corrected it,
 * and what the app made of it: its category and tags, its age, whether it is compromising and its
 * language, each saying where it will come up.
 */
function Preview({
  draft,
  preview,
  spelling,
  edited,
  round,
  saving,
  failure,
  onBack,
  onUndoSpelling,
  onSave,
}: PreviewProps) {
  const { t, i18n } = useTranslation();
  const someone = t('pickDilemmas.someone');
  const example = t('myDilemmas.preview.example');
  const { classification, verdict } = preview;
  const doubtful = verdict === 'doubtful';
  const text = stored(draft.question.trim(), someone);
  const options = draft.options.map(({ text: option }) => stored(option.trim(), someone));
  const hasGap = [text, ...options].some((part) => part.includes(GAP_MARKER));
  // What changes from the version that plays now, when editing.
  const changes = (part: 'category' | 'age' | 'compromising') =>
    edited !== undefined &&
    (part === 'category'
      ? edited.category !== classification.category ||
        edited.tags.join() !== classification.tags.join()
      : part === 'age'
        ? edited.minimumAge !== classification.minimumAge
        : edited.compromising !== classification.compromising);
  const category = t(`categories.${classification.category}`);

  return (
    <>
      <EditorHeader title={t('myDilemmas.preview.title')} round={round} onBack={onBack} />
      {/* Only the preview scrolls, and it has nothing to focus: the keyboard scrolls it from here. */}
      <main className={styles.main} tabIndex={0}>
        {doubtful && (
          <p role="status" className={styles.status}>
            <Icon name="hourglass" size={20} />
            <span>
              {edited ? t('myDilemmas.preview.doubtfulChanges') : t('myDilemmas.preview.doubtful')}
              {!edited &&
                round !== undefined &&
                ` ${t('myDilemmas.preview.doubtfulRound', { number: round })}`}
            </span>
          </p>
        )}
        {spelling && (
          <p role="status" className={styles.status}>
            <Icon name="spellcheck" size={20} />
            <span className={styles.statusText}>
              {spelling.undone
                ? t('myDilemmas.preview.spellingUndone')
                : t('myDilemmas.preview.spellingCorrected')}
              <button
                type="button"
                className={styles.link}
                disabled={saving}
                onClick={() => onUndoSpelling(!spelling.undone)}
              >
                {spelling.undone
                  ? t('myDilemmas.preview.spellingRedo')
                  : t('myDilemmas.preview.spellingUndo')}
              </button>
            </span>
          </p>
        )}
        <p className={styles.lead}>{t('myDilemmas.preview.asPlayers')}</p>
        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span>
              {[category, classification.tags.map((tag) => `#${tag}`).join(' ')]
                .filter((part) => part !== '')
                .join(' · ')}
            </span>
            {(classification.minimumAge === 18 || classification.compromising) && (
              <span className={styles.marks}>
                {classification.minimumAge === 18 && (
                  <span className={styles.mark}>
                    <Icon name="adultsOnly" size={14} />
                    {t('pickDilemmas.adultsOnly')}
                  </span>
                )}
                {classification.compromising && (
                  <span className={styles.mark}>
                    <Icon name="heartBroken" size={14} />
                    {t('pickDilemmas.compromising')}
                  </span>
                )}
              </span>
            )}
          </div>
          <h2 className={styles.question}>
            <DilemmaText text={text} personInTheGap={example} />
          </h2>
          <ol
            className={styles.options}
            data-layout={options.length === 2 ? 'pair' : 'list'}
            aria-label={t('myDilemmas.manage.options')}
          >
            {options.map((option, index) => (
              <li
                key={index}
                className={styles.option}
                style={{ '--swatch': optionColor(index, options.length) } as object}
              >
                <DilemmaText text={option} personInTheGap={example} />
              </li>
            ))}
          </ol>
        </article>
        {hasGap && (
          <p className={styles.caption}>{t('myDilemmas.preview.gapNote', { name: example })}</p>
        )}
        {!classification.fixedOrder && (
          <p className={styles.caption}>{t('myDilemmas.preview.colors')}</p>
        )}
        <section className={styles.section} aria-labelledby="preview-classification">
          <div className={styles.sectionHead}>
            <h2 id="preview-classification" className={styles.sectionTitle}>
              {t('myDilemmas.preview.classification')}
            </h2>
            <span className={styles.sectionHint}>{t('myDilemmas.preview.classificationHint')}</span>
          </div>
          <ul className={styles.facts}>
            <Fact
              icon="sell"
              title={t('myDilemmas.preview.category', { category })}
              text={classification.tags.map((tag) => `#${tag}`).join(' ')}
              changes={changes('category')}
            />
            {classification.minimumAge === 18 ? (
              <Fact
                icon="adultsOnly"
                title={t('myDilemmas.preview.adults')}
                text={t('myDilemmas.preview.adultsText')}
                changes={changes('age')}
              />
            ) : (
              <Fact
                icon="cake"
                title={t('myDilemmas.preview.from16')}
                text={t('myDilemmas.preview.from16Text')}
                changes={changes('age')}
              />
            )}
            {classification.compromising && (
              <Fact
                icon="heartBroken"
                title={t('myDilemmas.preview.compromising')}
                text={t('myDilemmas.preview.compromisingText')}
                changes={changes('compromising')}
              />
            )}
            <Fact
              icon="translate"
              title={t('myDilemmas.preview.language', {
                language: languageName(classification.language, i18n.language),
              })}
              text={t('myDilemmas.preview.languageText')}
              changes={false}
            />
          </ul>
        </section>
        <p className={styles.note}>
          <Icon name="lock" size={18} />
          {edited ? t('myDilemmas.preview.saveEdit') : t('myDilemmas.preview.saveCreate')}
        </p>
        {failure && (
          <p role="alert" className={styles.status} data-tone="alert">
            <Icon name="info" size={20} />
            {t(FAILURE_TEXTS[failure].preview)}
          </p>
        )}
      </main>
      <footer className={styles.footer}>
        <button type="button" className={styles.secondary} onClick={onBack}>
          {t('myDilemmas.preview.edit')}
        </button>
        <button type="button" className={styles.primary} disabled={saving} onClick={onSave}>
          {edited
            ? t('myDilemmas.preview.saveChanges')
            : doubtful || round === undefined
              ? t('myDilemmas.preview.save')
              : t('myDilemmas.preview.put', { number: round })}
        </button>
      </footer>
    </>
  );
}

interface FactProps {
  readonly icon: IconName;
  readonly title: string;
  /** Where that makes it come up, or its tags; empty for nothing. */
  readonly text: string;
  /** Whether it changes from the version that plays now. */
  readonly changes: boolean;
}

/** One thing the app made of the dilemma, and where that makes it come up, on one line. */
function Fact({ icon, title, text, changes }: FactProps) {
  const { t } = useTranslation();
  return (
    <li className={styles.fact}>
      <Icon name={icon} size={20} />
      <span>
        <strong>{title}</strong>
        {text !== '' && (
          <>
            {' '}
            <span>{text}</span>
          </>
        )}
        {changes && (
          <>
            {' '}
            <span className={styles.changes}>{t('myDilemmas.preview.changes')}</span>
          </>
        )}
      </span>
    </li>
  );
}
