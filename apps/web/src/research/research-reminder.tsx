import { Dialog } from 'radix-ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import account from '../account/account.module.css';
import { Icon } from '../components/icon.tsx';
import type { LanguageDto } from '@thelever-app/protocol';
import { useRoomApi } from '../room/room-api-context.tsx';
import { useResearchConsent } from './research-consent-context.tsx';
import { ResearchQuestion } from './research-question.tsx';
import styles from './research.module.css';

/**
 * Whether the end of this game shows the reminder of the research consent: to an adult who has
 * not given it, the first time a game of theirs ends. Decided once, when the end shows, so the
 * reminder stays while the room server keeps that it was shown.
 */
export function useResearchReminder(): boolean {
  const { research } = useResearchConsent();
  const [due] = useState(
    () => research?.reminderDue === true && !research.given.includes('research'),
  );
  return due;
}

/**
 * The reminder of the research consent, in the place of the notice of the end of a game: a line
 * that opens the research question over the end, without leaving it. Shown once: the room server
 * is told as soon as it shows. Closed, it counts as answered without giving anything, so the
 * question is not asked again on the home.
 */
export function ResearchReminder() {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const { research, onChanged } = useResearchConsent();
  const [asking, setAsking] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // What it answers is of the player, not of this screen: it counts also once the end is gone.
    // Not kept this time, the next end of a game shows the reminder again.
    api.researchReminderShown().then(onChanged, () => undefined);
  }, [api, onChanged]);

  if (!research || done) return null;

  const close = () => {
    setDone(true);
    api
      .answerResearchQuestion({
        research: false,
        commercialLicence: false,
        shownAsGiven: research.given,
        shown: research.current,
        moment: 'reminder',
        language: (i18n.resolvedLanguage ?? 'es') as LanguageDto,
        globalPrivacyControl: false,
      })
      .then(onChanged, () => undefined);
  };

  return (
    <div className={account.notice} role="note">
      <Icon name="science" size={22} />
      <p className={account.noticeText}>
        <button type="button" className={styles.reminderLink} onClick={() => setAsking(true)}>
          {t('research.title')}
        </button>
      </p>
      <button
        type="button"
        className={account.dismiss}
        aria-label={t('account.dismiss')}
        onClick={close}
      >
        <Icon name="close" size={18} />
      </button>
      <Dialog.Root open={asking} onOpenChange={setAsking}>
        <Dialog.Portal>
          <Dialog.Content className={styles.over} aria-describedby={undefined}>
            <Dialog.Title className={styles.hidden}>{t('research.title')}</Dialog.Title>
            <ResearchQuestion
              research={research}
              moment="reminder"
              header={
                <header className={styles.header}>
                  <Dialog.Close className={styles.close} aria-label={t('research.close')}>
                    <Icon name="close" />
                  </Dialog.Close>
                </header>
              }
              onDone={() => setDone(true)}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
