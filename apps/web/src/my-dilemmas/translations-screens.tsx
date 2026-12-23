import {
  type FilterReasonDto,
  GAP_MARKER,
  MAXIMUM_TRANSLATED_OPTION_LENGTH,
  MAXIMUM_TRANSLATED_QUESTION_LENGTH,
  type MyDilemmaResponseDto,
} from '@thelever-app/protocol';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';
import { Icon } from '../components/icon.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import { deviceLanguage, SUPPORTED_LANGUAGES } from '../i18n/i18n.ts';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';
import { CreatorBlocked, useCreatorBlock } from './creator-blocked.tsx';
import {
  capitalized,
  editable,
  type Failure,
  failureOf,
  gapToken,
  isCreatorBlocked,
  languageName,
  myDilemmaPath,
  stored,
  translationPath,
  translationsPath,
} from './my-dilemmas.ts';
import { ManageDilemmaLoading } from './my-dilemmas-loading.tsx';
import { filterReasons, ReasonsSheet } from './reasons-sheet.tsx';
import styles from './my-dilemmas.module.css';

type Translation = MyDilemmaResponseDto['translations'][number];

/** In the order the app lists its languages. */
function inOrder(translations: readonly Translation[]): Translation[] {
  return [...translations].sort(
    (a, b) => SUPPORTED_LANGUAGES.indexOf(a.language) - SUPPORTED_LANGUAGES.indexOf(b.language),
  );
}

type Load = 'loading' | 'failed' | MyDilemmaResponseDto;

/** The dilemma of the player whose translations they review; `reload` asks for it again. */
function useDilemma(dilemmaId: string): { readonly load: Load; readonly reload: () => void } {
  const { i18n } = useTranslation();
  const api = useRoomApi();
  const language = deviceLanguage(i18n);
  const [load, setLoad] = useState<Load>('loading');
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    let current = true;
    api.myDilemma(dilemmaId, language).then(
      (dilemma) => current && setLoad(dilemma),
      () => current && setLoad('failed'),
    );
    return () => {
      current = false;
    };
  }, [api, dilemmaId, language, asked]);
  return { load, reload: () => setAsked((count) => count + 1) };
}

/** In place of the dilemma while it comes, or when it could not be opened. */
function NotLoaded({ load, onRetry }: { readonly load: Load; readonly onRetry: () => void }) {
  const { t } = useTranslation();
  if (load !== 'failed') {
    return (
      <main className={styles.manageMain} aria-busy="true">
        <ManageDilemmaLoading />
      </main>
    );
  }
  return (
    <main className={styles.empty}>
      <p role="alert" className={styles.emptyTitle}>
        {t('myDilemmas.editor.loadFailed')}
      </p>
      <button type="button" className={styles.secondary} onClick={onRetry}>
        {t('myDilemmas.retry')}
      </button>
    </main>
  );
}

/**
 * /my-dilemmas/:dilemmaId/translations: the languages the app translated the dilemma into, each
 * automatic or reviewed by the player, for them to review before publishing it.
 */
export function TranslationsScreen() {
  const { t } = useTranslation();
  const { dilemmaId = '' } = useParams();
  const { load, reload } = useDilemma(dilemmaId);
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <header className={styles.header}>
        <Link
          className={styles.back}
          to={myDilemmaPath(dilemmaId)}
          aria-label={t('myDilemmas.back')}
        >
          <Icon name="arrowBack" />
        </Link>
        <h1 className={styles.manageTitle}>{t('myDilemmas.translations.title')}</h1>
      </header>
      {typeof load === 'string' ? (
        <NotLoaded load={load} onRetry={reload} />
      ) : (
        <main className={styles.manageMain}>
          <p className={styles.lead}>{t('myDilemmas.translations.hint')}</p>
          <ul className={styles.languages}>
            {inOrder(load.translations).map(({ language, translation }) => (
              <li key={language}>
                <Link className={styles.language} to={translationPath(dilemmaId, language)}>
                  <span className={styles.actionText}>
                    <span lang={language} className={styles.languageName}>
                      {capitalized(languageName(language, language))}
                    </span>
                    <span className={styles.actionHint}>
                      {t(`myDilemmas.translations.${translation}`)}
                    </span>
                  </span>
                  <Icon name={translation === 'reviewed' ? 'checkCircle' : 'edit'} size={20} />
                </Link>
              </li>
            ))}
          </ul>
        </main>
      )}
    </div>
  );
}

/** /my-dilemmas/:dilemmaId/translations/:translation: one of them, beside its original. */
export function TranslationScreen() {
  const { t, i18n } = useTranslation();
  const { dilemmaId = '', translation: language = '' } = useParams();
  const { load, reload } = useDilemma(dilemmaId);
  const { block, ask } = useCreatorBlock({ atOnce: false });
  if (block) {
    return (
      <div className={`${screen.screen} ${screen.fixed}`}>
        <CreatorBlocked block={block} />
      </div>
    );
  }
  if (typeof load === 'string') {
    return (
      <div className={`${screen.screen} ${screen.fixed}`}>
        <header className={styles.header}>
          <Link
            className={styles.back}
            to={translationsPath(dilemmaId)}
            aria-label={t('myDilemmas.back')}
          >
            <Icon name="arrowBack" />
          </Link>
          <h1 className={styles.manageTitle}>{t('myDilemmas.translations.title')}</h1>
        </header>
        <NotLoaded load={load} onRetry={reload} />
      </div>
    );
  }
  const translation = load.translations.find((one) => one.language === language);
  // Only the translations of a private dilemma are the player's to correct.
  if (!translation || load.visibility === 'public') {
    return <Navigate to={myDilemmaPath(dilemmaId)} replace />;
  }
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <TranslationForm
        key={`${translation.language}-${i18n.language}`}
        dilemma={load}
        translation={translation}
        onBlocked={ask}
      />
    </div>
  );
}

/** Why the translation was not saved. */
type Notice =
  | { readonly kind: 'rejected'; readonly reasons: readonly FilterReasonDto[] }
  | { readonly kind: 'changes' }
  | { readonly kind: 'failed'; readonly failure: Failure };

const FAILURE_TEXTS = {
  'daily-limit': 'myDilemmas.editor.dailyLimit',
  unavailable: 'myDilemmas.translations.unavailable',
  failed: 'myDilemmas.translations.failed',
} as const satisfies Record<Failure, string>;

interface TranslationFormProps {
  readonly dilemma: MyDilemmaResponseDto;
  readonly translation: Translation;
  readonly onBlocked: () => void;
}

/** The original and, below it, its translation to correct, with as many options. */
function TranslationForm({ dilemma, translation, onBlocked }: TranslationFormProps) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const navigate = useNavigate();
  const questionId = useId();
  const someone = t('pickDilemmas.someone');
  const token = gapToken(someone);
  const language = languageName(translation.language, i18n.language);
  const [question, setQuestion] = useState(editable(translation.text, someone));
  const [options, setOptions] = useState(
    translation.options.map((option) => editable(option, someone)),
  );
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<Notice | undefined>(undefined);
  const [reasonsOpen, setReasonsOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const text = stored(question.trim(), someone);
  const texts = options.map((option) => stored(option.trim(), someone));
  const changed =
    text !== translation.text ||
    texts.some((option, index) => option !== translation.options[index]);
  const ready = text !== '' && texts.every((option) => option !== '');
  // The gap counts as its marker for the room server, whatever its length on screen.
  const room = (value: string) =>
    (value.split(token).length - 1) * (token.length - GAP_MARKER.length);

  const toTheList = () => void navigate(translationsPath(dilemma.dilemmaId), { replace: true });
  const save = () => {
    // Reviewed already and as it was: there is nothing to save.
    if (!changed && translation.translation === 'reviewed') {
      toTheList();
      return;
    }
    setChecking(true);
    setNotice(undefined);
    api
      .correctMyTranslation(dilemma.dilemmaId, translation.language, {
        text,
        options: texts,
        language: deviceLanguage(i18n),
      })
      .then(
        (answer) => {
          if (answer.result === 'saved') {
            toTheList();
            return;
          }
          setChecking(false);
          setNotice({ kind: 'rejected', reasons: answer.reasons });
        },
        (error: unknown) => {
          if (isCreatorBlocked(error)) onBlocked();
          setChecking(false);
          setNotice(
            error instanceof RoomApiError && error.code === 'translation-changes-the-dilemma'
              ? { kind: 'changes' }
              : { kind: 'failed', failure: failureOf(error) },
          );
        },
      );
  };

  return (
    <>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.back}
          aria-label={t('myDilemmas.back')}
          onClick={() => (changed ? setLeaving(true) : toTheList())}
        >
          <Icon name="arrowBack" />
        </button>
        <h1 className={styles.manageTitle}>
          {capitalized(t('myDilemmas.translations.translationTo', { language }))}
        </h1>
      </header>
      <main className={styles.manageMain}>
        {notice && (
          <div role="alert" className={styles.status} data-tone="alert">
            <Icon name={notice.kind === 'rejected' ? 'block' : 'info'} size={20} />
            {notice.kind === 'rejected' ? (
              <span className={styles.statusText}>
                <span>
                  <strong>{t('myDilemmas.translations.rejected')}</strong>{' '}
                  {notice.reasons
                    .map(({ rule }) => t(`myDilemmas.reasons.rules.${rule}`))
                    .join(' ')}
                </span>
                <button type="button" className={styles.link} onClick={() => setReasonsOpen(true)}>
                  {t('myDilemmas.editor.reasonsLink')}
                </button>
              </span>
            ) : (
              <span>
                {notice.kind === 'changes'
                  ? t('myDilemmas.translations.changes', { someone })
                  : t(FAILURE_TEXTS[notice.failure])}
              </span>
            )}
          </div>
        )}
        <article className={styles.dilemmaCard}>
          <span className={styles.cardNote}>
            {t('myDilemmas.translations.original', {
              language: languageName(dilemma.language, i18n.language),
            })}
          </span>
          <h2 lang={dilemma.language} className={styles.dilemmaText}>
            <DilemmaText text={dilemma.text} personInTheGap={someone} />
          </h2>
          <ol
            lang={dilemma.language}
            className={styles.optionList}
            aria-label={t('myDilemmas.manage.options')}
          >
            {dilemma.options.map((option) => (
              <li key={option.id} className={styles.optionItem}>
                <DilemmaText text={option.text} personInTheGap={someone} />
              </li>
            ))}
          </ol>
        </article>
        <div className={styles.field}>
          <label htmlFor={questionId} className={styles.label}>
            {t('myDilemmas.editor.question')}
          </label>
          <textarea
            id={questionId}
            lang={translation.language}
            className={styles.textarea}
            maxLength={MAXIMUM_TRANSLATED_QUESTION_LENGTH + room(question)}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
        </div>
        <fieldset className={styles.field}>
          <legend className={styles.label}>{t('myDilemmas.editor.options')}</legend>
          {options.map((option, index) => (
            <div key={index} className={styles.optionRow}>
              <input
                lang={translation.language}
                className={styles.input}
                aria-label={t('myDilemmas.editor.optionPlaceholder', { number: index + 1 })}
                maxLength={MAXIMUM_TRANSLATED_OPTION_LENGTH + room(option)}
                value={option}
                onChange={(event) =>
                  setOptions(options.map((one, at) => (at === index ? event.target.value : one)))
                }
              />
            </div>
          ))}
        </fieldset>
      </main>
      <footer className={styles.footer}>
        <button
          type="button"
          className={styles.primary}
          disabled={checking || !ready}
          onClick={save}
        >
          {checking && (
            <span className={styles.spin}>
              <Icon name="progressActivity" size={20} />
            </span>
          )}
          {checking
            ? t('myDilemmas.translations.checking')
            : ready
              ? t('myDilemmas.translations.save')
              : t('myDilemmas.editor.incomplete')}
        </button>
      </footer>
      {reasonsOpen && notice?.kind === 'rejected' && (
        <ReasonsSheet
          decidedBy="filter"
          of="translation"
          reasons={filterReasons(notice.reasons)}
          onClose={() => setReasonsOpen(false)}
        />
      )}
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title={t('myDilemmas.editor.discardTitle')}
        text={t('myDilemmas.editor.discardText')}
        confirm={t('myDilemmas.editor.discardConfirm')}
        onConfirm={toTheList}
        cancel={t('myDilemmas.editor.discardCancel')}
      />
    </>
  );
}
