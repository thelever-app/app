import type { FirstAccessResponseDto } from '@thelever-app/protocol';
import { type ReactNode, useActionState, useEffect, useRef, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import { InlineAlert } from '../components/screen-note.tsx';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';
import { FundingSheet } from './funding-sheet.tsx';
import { legalPathsIn } from './legal-links.ts';
import styles from './first-access.module.css';

/** The five points of the game consent, before its statement. */
const POINTS: readonly (readonly [
  'play' | 'notSold' | 'group' | 'deleted' | 'decide',
  IconName,
])[] = [
  ['play', 'sportsEsports'],
  ['notSold', 'block'],
  ['group', 'groups'],
  ['deleted', 'autoDelete'],
  ['decide', 'tune'],
];

interface LegalScreenProps {
  readonly status: FirstAccessResponseDto;
  /** Where the first access is once what the person accepted is kept. */
  readonly onAccepted: (status: FirstAccessResponseDto) => void;
  /** Whether the person comes from the age in this visit, so the consent is its second step. */
  readonly afterTheAge: boolean;
}

/**
 * The legal documents still to accept. The terms of use and the game consent, each with its own
 * box, unchecked; terms that changed so much they must be accepted again, on a screen of their
 * own; and a game consent that must be given again, with a notice that it changed. Without them,
 * nothing of the app is reachable.
 */
export function LegalScreen({ status, onAccepted, afterTheAge }: LegalScreenProps) {
  const termsPending = status.pending.includes('terms-of-use');
  if (termsPending && status.changed.includes('terms-of-use')) {
    return <NewTerms status={status} onAccepted={onAccepted} />;
  }
  return (
    <GameConsent
      status={status}
      onAccepted={onAccepted}
      withTerms={termsPending}
      afterTheAge={afterTheAge}
    />
  );
}

/**
 * Brought into view when it shows, where it is: who declines at the buttons at the bottom may have
 * scrolled away from it.
 */
function InView({ children }: { readonly children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** Terms accepted before in a version that is no longer enough. */
function NewTerms({ status, onAccepted }: Omit<LegalScreenProps, 'afterTheAge'>) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const [accepted, setAccepted] = useState(false);
  // How many times the player declined: each one brings the reason into view again.
  const [declined, setDeclined] = useState(0);
  const [failed, accept, pending] = useActionState(async () => {
    try {
      onAccepted(await api.acceptDocument('terms-of-use', status.current['terms-of-use']));
      return false;
    } catch {
      return true;
    }
  }, false);
  return (
    <form className={`${screen.screen} ${screen.fixed}`} action={accept}>
      <main className={styles.scroll}>
        <h1 className={styles.title}>{t('firstAccess.newTerms.title')}</h1>
        <p className={styles.muted}>{t('firstAccess.newTerms.lead')}</p>
        <a
          className={styles.link}
          href={legalPathsIn(i18n.language).terms}
          target="_blank"
          rel="noopener"
        >
          {t('firstAccess.newTerms.read')}
          <Icon name="openInNew" size={18} />
        </a>
        {declined > 0 && (
          <InView key={declined}>
            <InlineAlert role="status">
              <Trans i18nKey="firstAccess.newTerms.declined" components={{ strong: <strong /> }} />
            </InlineAlert>
          </InView>
        )}
        {failed && <InlineAlert>{t('roomErrors.unknown')}</InlineAlert>}
      </main>
      <footer className={styles.actions}>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
          />
          <span>{t('firstAccess.newTerms.check')}</span>
        </label>
        <button type="submit" className={styles.primary} disabled={!accepted || pending}>
          {accepted ? t('firstAccess.newTerms.accept') : t('firstAccess.consent.checkOne')}
        </button>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => setDeclined((count) => count + 1)}
        >
          {t('firstAccess.decline')}
        </button>
      </footer>
    </form>
  );
}

/** The game consent, and before it the terms of use when they are still to accept. */
function GameConsent({
  status,
  onAccepted,
  withTerms,
  afterTheAge,
}: LegalScreenProps & { readonly withTerms: boolean }) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const links = legalPathsIn(i18n.language);
  const [terms, setTerms] = useState(false);
  const [consent, setConsent] = useState(false);
  // How many times the player declined: each one brings the reason into view again.
  const [declined, setDeclined] = useState(0);
  const [funding, setFunding] = useState(false);
  const changed = status.changed.includes('game-consent');
  const ready = consent && (!withTerms || terms);

  const [failed, accept, pending] = useActionState(async () => {
    try {
      // Each one apart, in the order they are asked for: the terms, then the game consent.
      if (withTerms) await api.acceptDocument('terms-of-use', status.current['terms-of-use']);
      onAccepted(await api.acceptDocument('game-consent', status.current['game-consent']));
      return false;
    } catch {
      return true;
    }
  }, false);

  return (
    <form className={`${screen.screen} ${screen.fixed}`} action={accept}>
      <main className={styles.scroll}>
        {afterTheAge && (
          <span className={styles.stepOf}>{t('firstAccess.stepOf', { step: 2, total: 2 })}</span>
        )}
        <h1 className={styles.title}>{t('firstAccess.consent.title')}</h1>
        {changed && (
          <p className={styles.note} role="status">
            <Trans i18nKey="firstAccess.consent.changed" components={{ strong: <strong /> }} />
          </p>
        )}
        {declined > 0 && (
          <InView key={declined}>
            <InlineAlert role="status">
              <Trans i18nKey="firstAccess.consent.declined" components={{ strong: <strong /> }} />
            </InlineAlert>
          </InView>
        )}
        <ul className={styles.points}>
          {POINTS.map(([point, icon]) => (
            <li key={point} className={styles.point} data-point={point}>
              <span className={styles.pointIcon}>
                <Icon name={icon} size={20} />
              </span>
              <p className={styles.pointText}>
                <strong>{t(`firstAccess.consent.points.${point}.title`)}</strong>{' '}
                {t(`firstAccess.consent.points.${point}.text`)}
              </p>
            </li>
          ))}
        </ul>
        <a className={styles.link} href={links.privacy} target="_blank" rel="noopener">
          {t('firstAccess.consent.privacy')}
          <Icon name="openInNew" size={18} />
        </a>
        <button type="button" className={styles.link} onClick={() => setFunding(true)}>
          {t('firstAccess.consent.funding')}
          <Icon name="chevronRight" size={18} />
        </button>
        <div className={styles.checks}>
          <p className={styles.note} data-testid="consent-why">
            <Trans i18nKey="firstAccess.consent.why" components={{ strong: <strong /> }} />
          </p>
          {withTerms && (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={terms}
                onChange={(event) => setTerms(event.target.checked)}
              />
              <span>
                <Trans
                  i18nKey="firstAccess.consent.terms"
                  components={{ terms: <a href={links.terms} target="_blank" rel="noopener" /> }}
                />
              </span>
            </label>
          )}
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            <span>{t('firstAccess.consent.statement')}</span>
          </label>
        </div>
        {failed && <InlineAlert>{t('roomErrors.unknown')}</InlineAlert>}
      </main>
      <footer className={styles.actions}>
        {/* Disabled, the button says what is still missing. */}
        <button type="submit" className={styles.primary} disabled={!ready || pending}>
          {ready
            ? t('firstAccess.continue')
            : withTerms && !terms && !consent
              ? t('firstAccess.consent.checkBoth')
              : t('firstAccess.consent.checkOne')}
        </button>
        <button
          type="button"
          className={styles.textButton}
          onClick={() => setDeclined((count) => count + 1)}
        >
          {t('firstAccess.decline')}
        </button>
      </footer>
      <FundingSheet open={funding} onOpenChange={setFunding} />
    </form>
  );
}
