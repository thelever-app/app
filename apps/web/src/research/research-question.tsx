import type {
  ConsentMomentDto,
  DatasetConsentDto,
  LanguageDto,
  ResearchStatusDto,
} from '@thelever-app/protocol';
import {
  type FormEvent,
  type ReactNode,
  startTransition,
  useActionState,
  useId,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { InlineAlert } from '../components/screen-note.tsx';
import { sendsGlobalPrivacyControl } from '../first-access/cookie-consent.ts';
import { FundingSheet } from '../first-access/funding-sheet.tsx';
import firstAccess from '../first-access/first-access.module.css';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';
import { useResearchConsent } from './research-consent-context.tsx';
import { WithdrawSheet } from './withdraw-sheet.tsx';
import styles from './research.module.css';

/** What «Ver todo lo que implica» tells of each consent, in the order it tells it. */
const DETAILS = {
  research: [
    'research.details.research.what',
    'research.details.research.sensitive',
    'research.details.research.pseudonym',
    'research.details.research.who',
    'research.details.research.when',
    'research.details.research.kept',
    'research.details.research.withdraw',
  ],
  'commercial-licence': [
    'research.details.licence.what',
    'research.details.licence.who',
    'research.details.licence.limits',
    'research.details.licence.separate',
    'research.details.licence.withdraw',
  ],
} as const;

/** The key of the texts of each consent. */
const TEXTS = { research: 'research', 'commercial-licence': 'licence' } as const;

interface ResearchQuestionProps {
  readonly research: ResearchStatusDto;
  /** Where it is answered from, which its counters tell apart. */
  readonly moment: ConsentMomentDto;
  /** Above the question: the way back or to close it, where there is one. */
  readonly header?: ReactNode;
  /** Once the room server keeps the answer. */
  readonly onDone: () => void;
}

/**
 * The research question: two checkboxes, unchecked until the person ticks them, and one button
 * that goes on whatever they say. The commercial licence consent only shows with the research
 * consent ticked, and cannot be ticked in a browser that sends Global Privacy Control. Where
 * something was given, the boxes show it, and unticking it asks to confirm before withdrawing it.
 */
export function ResearchQuestion({ research, moment, header, onDone }: ResearchQuestionProps) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const { onChanged } = useResearchConsent();
  const titleId = useId();
  const gpc = sendsGlobalPrivacyControl();
  const hadResearch = research.given.includes('research');
  const hadLicence = research.given.includes('commercial-licence');
  const [ticked, setTicked] = useState({ research: hadResearch, licence: hadLicence });
  const [funding, setFunding] = useState(false);
  const [withdrawing, setWithdrawing] = useState<DatasetConsentDto>();
  const withdrawn: DatasetConsentDto | undefined =
    hadResearch && !ticked.research
      ? 'research'
      : hadLicence && !ticked.licence
        ? 'commercial-licence'
        : undefined;

  const [failed, answer, pending] = useActionState(async () => {
    try {
      onChanged(
        await api.answerResearchQuestion({
          research: ticked.research,
          commercialLicence: ticked.research && ticked.licence,
          shownAsGiven: research.given,
          shown: research.current,
          moment,
          language: (i18n.resolvedLanguage ?? 'es') as LanguageDto,
          globalPrivacyControl: gpc,
        }),
      );
      setWithdrawing(undefined);
      onDone();
      return false;
    } catch {
      setWithdrawing(undefined);
      return true;
    }
  }, false);

  // Not the action of the form: React resets the form after it, and the boxes with it, also when
  // the answer was not kept and the person has to try again.
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (withdrawn && !withdrawing) setWithdrawing(withdrawn);
    else startTransition(answer);
  };

  return (
    <form
      className={`${screen.screen} ${screen.fixed}`}
      aria-labelledby={titleId}
      onSubmit={submit}
    >
      {header}
      <main className={firstAccess.scroll}>
        <span className={styles.pill}>{t('research.optional')}</span>
        <h1 id={titleId} className={styles.title}>
          {t('research.title')}
        </h1>
        <p className={styles.lead}>{t('research.lead')}</p>
        <ConsentCard
          consent="research"
          checked={ticked.research}
          onChange={(checked) =>
            setTicked(({ licence }) => ({ research: checked, licence: checked && licence }))
          }
        />
        {ticked.research && (
          <ConsentCard
            consent="commercial-licence"
            checked={ticked.licence}
            unavailable={gpc && !hadLicence}
            onChange={(checked) => setTicked((before) => ({ ...before, licence: checked }))}
          />
        )}
        <button type="button" className={styles.link} onClick={() => setFunding(true)}>
          {t('firstAccess.consent.funding')}
          <Icon name="chevronRight" size={18} />
        </button>
        {failed && <InlineAlert>{t('roomErrors.unknown')}</InlineAlert>}
      </main>
      <footer className={firstAccess.actions}>
        <button type="submit" className={firstAccess.primary} disabled={pending}>
          {t('firstAccess.continue')}
        </button>
      </footer>
      <FundingSheet open={funding} onOpenChange={setFunding} />
      {withdrawing && (
        <WithdrawSheet
          consent={withdrawing}
          pending={pending}
          onConfirm={() => startTransition(answer)}
          onClose={() => setWithdrawing(undefined)}
        />
      )}
    </form>
  );
}

interface ConsentCardProps {
  readonly consent: DatasetConsentDto;
  readonly checked: boolean;
  /**
   * Whether the browser sends Global Privacy Control, which stands for rejecting it. One given
   * before is shown as it stands, to withdraw it.
   */
  readonly unavailable?: boolean;
  readonly onChange: (checked: boolean) => void;
}

/** One consent: its checkbox with its statement, a line of what it means, and the rest on demand. */
function ConsentCard({ consent, checked, unavailable = false, onChange }: ConsentCardProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const texts = TEXTS[consent];
  return (
    <section className={styles.card} data-consent={consent} data-unavailable={unavailable}>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={checked && !unavailable}
          disabled={unavailable}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>{t(`research.${texts}.statement`)}</span>
      </label>
      <p className={styles.summary}>{t(`research.${texts}.summary`)}</p>
      {unavailable && (
        <p className={styles.unavailable}>{t('research.licence.globalPrivacyControl')}</p>
      )}
      <button
        type="button"
        className={styles.link}
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={() => setOpen((before) => !before)}
      >
        {open ? t('research.details.close') : t('research.details.open')}
      </button>
      {open && (
        <ul id={detailsId} className={styles.details}>
          {DETAILS[consent].map((detail) => (
            <li key={detail}>
              <p>
                <strong>{t(`${detail}.title`)}</strong> {t(`${detail}.text`)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
