import type { LanguageDto } from '@thelever-app/protocol';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useAccount } from '../account/account-context.tsx';
import { HISTORY_PATH, SIGN_IN_PATH } from '../account/account-paths.ts';
import { signInFrom } from '../account/sign-in-screen.tsx';
import { SignOutSheet } from '../account/sign-out-sheet.tsx';
import { Icon, type IconName } from '../components/icon.tsx';
import { Switch } from '../components/switch.tsx';
import { useDonationUrl } from '../config/donation-url.tsx';
import { FeedbackSheet } from '../feedback/feedback-sheet.tsx';
import { legalPathsIn } from '../first-access/legal-links.ts';
import { HOME_PATH } from '../home-path.ts';
import screen from '../screens/screen.module.css';
import { useBrowserNotices } from '../reminder/browser-notices.tsx';
import { DailyReminderRefusal } from '../reminder/daily-reminder-sheets.tsx';
import {
  type ReminderRefusal,
  useTurnOnTheDailyReminder,
} from '../reminder/turn-on-the-daily-reminder.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { useMuted } from '../sound/sound-context.tsx';
import { LANGUAGE_NAMES, LanguageSheet } from './language-sheet.tsx';
import { SettingsHeader } from './settings-header.tsx';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { useResearchConsent } from '../research/research-consent-context.tsx';
import { changeCookies } from './change-cookies.ts';
import { DataDeletedScreen } from './data-deleted-screen.tsx';
import { DeleteDataSheet } from './delete-data-sheet.tsx';
import {
  CONTACT_EMAIL,
  CONTACT_PATH,
  CREDITS_PATH,
  FUNDING_PATH,
  RESEARCH_PATH,
  PERMISSIONS_PATH,
  YOUR_DATA_PATH,
} from './settings-paths.ts';
import styles from './settings.module.css';

/** What a row of the settings says: its name and, below, what it is about. */
function RowText({
  title,
  detail,
  titleId,
  detailId,
}: {
  readonly title: string;
  readonly detail?: string;
  readonly titleId?: string;
  readonly detailId?: string;
}) {
  return (
    <span className={styles.rowText}>
      <span id={titleId}>{title}</span>
      {detail && (
        <span id={detailId} className={styles.rowDetail}>
          {detail}
        </span>
      )}
    </span>
  );
}

/** A block of the settings, with its heading. */
function Block({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section className={styles.block} aria-label={title}>
      <h2 className={styles.blockTitle}>{title}</h2>
      <div className={styles.rows}>{children}</div>
    </section>
  );
}

/**
 * «Recordatorio diario»: on or off, as the room server keeps it for the device. Turning it on asks
 * the browser for the notices, and says why if this device cannot take them. Not where the browser
 * never takes notices, nor where the room server sends none.
 */
function DailyReminderRow() {
  const { t } = useTranslation();
  const api = useRoomApi();
  const notices = useBrowserNotices();
  const turnOn = useTurnOnTheDailyReminder();
  const titleId = useId();
  const detailId = useId();
  // Undefined while it is asked for; null where there is no daily reminder to change.
  const [on, setOn] = useState<boolean | null | undefined>(undefined);
  const [changing, setChanging] = useState(false);
  const [failed, setFailed] = useState(false);
  const [refusal, setRefusal] = useState<ReminderRefusal>();

  const takesNotices = notices.here() !== 'unavailable';

  useEffect(() => {
    if (!takesNotices) return;
    let active = true;
    api.dailyReminder().then(
      (reminder) => active && setOn(reminder.publicKey === null ? null : reminder.on),
      () => active && setOn(null),
    );
    return () => {
      active = false;
    };
  }, [api, takesNotices]);

  if (!takesNotices || on === null) return null;

  // From the touch itself, so the browser may ask for the notices.
  const change = async (next: boolean) => {
    setChanging(true);
    setFailed(false);
    try {
      if (!next) {
        await api.turnOffDailyReminder();
        setOn(false);
      } else {
        const turned = await turnOn();
        if (turned === 'on') setOn(true);
        else if (turned !== 'unanswered') setRefusal(turned);
      }
    } catch {
      setFailed(true);
    }
    setChanging(false);
  };

  return (
    <>
      <label className={styles.row}>
        <Icon name={on ? 'notificationsActive' : 'notificationsOff'} size={22} />
        <span className={styles.rowText}>
          <span id={titleId}>{t('dailyReminder.settings.title')}</span>
          {failed ? (
            <span id={detailId} role="alert" className={styles.rowDetail}>
              {t('roomErrors.unknown')}
            </span>
          ) : (
            <span id={detailId} className={styles.rowDetail}>
              {t('dailyReminder.settings.hint')}
            </span>
          )}
        </span>
        <Switch
          checked={on === true}
          disabled={on === undefined || changing}
          aria-labelledby={titleId}
          aria-describedby={detailId}
          data-testid="daily-reminder-switch"
          onChange={(event) => void change(event.target.checked)}
        />
      </label>
      {refusal && <DailyReminderRefusal refusal={refusal} onClose={() => setRefusal(undefined)} />}
    </>
  );
}

/**
 * /settings, from the start: the way to support TheLever first, then each block with the rows that
 * work today. The age is neither shown nor changed here: it cannot be.
 */
export function SettingsScreen({
  adsenseClient,
}: {
  /** The publisher of the cookie manager of Google; none where there are no cookies to change. */
  readonly adsenseClient?: string | undefined;
}) {
  const { t, i18n } = useTranslation();
  const underEighteen = useUnderEighteen();
  const { research } = useResearchConsent();
  const donationUrl = useDonationUrl();
  const [muted, setMuted] = useMuted();
  const [choosingLanguage, setChoosingLanguage] = useState(false);
  const supportText = useId();
  const soundTitle = useId();
  const soundText = useId();
  const legal = legalPathsIn(i18n.resolvedLanguage ?? 'es');
  const language = LANGUAGE_NAMES[(i18n.resolvedLanguage ?? 'es') as LanguageDto];
  const page = (icon: IconName, title: string, href: string) => (
    <a
      className={styles.row}
      href={href}
      target="_blank"
      rel="noopener"
      aria-label={t('appSettings.outside', { name: title })}
    >
      <Icon name={icon} size={22} />
      <RowText title={title} />
      <Icon name="openInNew" size={20} />
    </a>
  );
  const screenOf = (icon: IconName, title: string, to: string, detail?: string) => (
    <Link className={styles.row} to={to}>
      <Icon name={icon} size={22} />
      <RowText title={title} {...(detail !== undefined && { detail })} />
      <Icon name="chevronRight" size={20} />
    </Link>
  );
  const { email, history } = useAccount();
  const { pathname } = useLocation();
  const [signingOut, setSigningOut] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [givingFeedback, setGivingFeedback] = useState(false);
  if (deleted) return <DataDeletedScreen />;

  return (
    <div className={screen.screen}>
      <SettingsHeader title={t('appSettings.title')} back={HOME_PATH} />
      <main className={styles.main}>
        {donationUrl && (
          <a
            className={styles.support}
            href={donationUrl}
            target="_blank"
            rel="noopener"
            aria-label={t('appSettings.support.label')}
            aria-describedby={supportText}
          >
            <Icon name="favorite" size={22} />
            <span className={styles.rowText}>
              <span>{t('appSettings.support.title')}</span>
              <span id={supportText} className={styles.rowDetail}>
                {t('appSettings.support.text')}
              </span>
            </span>
            <Icon name="openInNew" size={20} />
          </a>
        )}
        <Block title={t('appSettings.account')}>
          {email === undefined ? (
            <Link className={styles.row} to={SIGN_IN_PATH} state={signInFrom(pathname)}>
              <Icon name="accountCircle" size={22} />
              <RowText title={t('account.signIn')} />
              <Icon name="chevronRight" size={20} />
            </Link>
          ) : (
            <>
              <div className={styles.row}>
                <Icon name="accountCircle" size={22} />
                <RowText title={email} detail={t('appSettings.connected')} />
              </div>
              <button type="button" className={styles.row} onClick={() => setSigningOut(true)}>
                <Icon name="logout" size={22} />
                <RowText title={t('account.signOut.confirm')} />
              </button>
            </>
          )}
        </Block>
        <Block title={t('appSettings.game')}>
          <button type="button" className={styles.row} onClick={() => setChoosingLanguage(true)}>
            <Icon name="translate" size={22} />
            <RowText title={t('appSettings.language')} detail={language} />
            <Icon name="chevronRight" size={20} />
          </button>
          <label className={styles.row}>
            <Icon name={muted ? 'volumeOff' : 'volumeUp'} size={22} />
            <RowText
              title={t('sound.label')}
              detail={t('sound.hint')}
              titleId={soundTitle}
              detailId={soundText}
            />
            <Switch
              checked={!muted}
              aria-labelledby={soundTitle}
              aria-describedby={soundText}
              onChange={(event) => setMuted(!event.target.checked)}
            />
          </label>
          <DailyReminderRow />
        </Block>
        <Block title={t('appSettings.myGames')}>
          {screenOf(
            'history',
            t('history.title'),
            HISTORY_PATH,
            email === undefined
              ? t('appSettings.gamesHere', { count: history.length })
              : t('appSettings.games', { count: history.length }),
          )}
        </Block>
        <Block title={t('appSettings.privacy')}>
          {screenOf(
            'verifiedUser',
            t('appSettings.permissions'),
            PERMISSIONS_PATH,
            t('appSettings.permissionsDetail'),
          )}
          {screenOf(
            'key',
            t('appSettings.yourData'),
            YOUR_DATA_PATH,
            t('appSettings.yourDataDetail'),
          )}
          {research &&
            screenOf(
              'science',
              t('appSettings.research'),
              RESEARCH_PATH,
              t('appSettings.researchDetail'),
            )}
          {page('policy', t('appSettings.privacyPolicy'), legal.privacy)}
          {page('gavel', t('appSettings.terms'), legal.terms)}
          <button
            type="button"
            className={styles.row}
            disabled={!adsenseClient}
            onClick={() => adsenseClient && void changeCookies(adsenseClient, underEighteen)}
          >
            <Icon name="cookie" size={22} />
            <RowText title={t('appSettings.cookies')} detail={t('appSettings.cookiesDetail')} />
            <Icon name="chevronRight" size={20} />
          </button>
          <button type="button" className={styles.row} onClick={() => setDeleting(true)}>
            <Icon name="delete" size={22} />
            <RowText
              title={t('appSettings.deleteData')}
              detail={t('appSettings.deleteDataDetail')}
            />
            <Icon name="chevronRight" size={20} />
          </button>
        </Block>
        <Block title={t('appSettings.about')}>
          {screenOf('payments', t('appSettings.funding'), FUNDING_PATH)}
          <button type="button" className={styles.row} onClick={() => setGivingFeedback(true)}>
            <Icon name="rateReview" size={22} />
            <RowText title={t('appSettings.feedback')} detail={t('appSettings.feedbackDetail')} />
            <Icon name="chevronRight" size={20} />
          </button>
          <Link className={styles.row} to={CONTACT_PATH}>
            <Icon name="mail" size={22} />
            <RowText title={t('appSettings.contact')} detail={CONTACT_EMAIL} />
            <Icon name="chevronRight" size={20} />
          </Link>
          {screenOf('info', t('appSettings.credits'), CREDITS_PATH)}
          {page('description', t('appSettings.legalNotice'), legal.legalNotice)}
        </Block>
      </main>
      <LanguageSheet open={choosingLanguage} onOpenChange={setChoosingLanguage} />
      {signingOut && <SignOutSheet onClose={() => setSigningOut(false)} />}
      {givingFeedback && (
        <FeedbackSheet moment="settings" ambience={null} onClose={() => setGivingFeedback(false)} />
      )}
      {deleting && (
        <DeleteDataSheet onClose={() => setDeleting(false)} onDeleted={() => setDeleted(true)} />
      )}
    </div>
  );
}
