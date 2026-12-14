import { Dialog } from 'radix-ui';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import { InlineAlert } from '../components/screen-note.tsx';
import sheet from '../components/sheet.module.css';
import styles from './daily-reminder.module.css';
import { type ReminderRefusal, useTurnOnTheDailyReminder } from './turn-on-the-daily-reminder.ts';

/** What each refusal of the device says, and the symbol it shows. */
const REFUSALS: Readonly<
  Record<ReminderRefusal, { readonly icon: IconName; readonly key: 'iphone' | 'blocked' }>
> = {
  'not-on-the-home-screen': { icon: 'mobileArrowUpRight', key: 'iphone' },
  blocked: { icon: 'notificationsOff', key: 'blocked' },
};

/**
 * The offer of the daily reminder after the first vote of a daily dilemma, once: «Activar el
 * recordatorio» turns it on, or says why this device cannot; «Ahora no» leaves it off, which
 * Settings can change.
 */
export function DailyReminderOffer({ onClose }: { readonly onClose: () => void }) {
  const { t } = useTranslation();
  const turnOn = useTurnOnTheDailyReminder();
  const [refusal, setRefusal] = useState<ReminderRefusal>();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  if (refusal) return <DailyReminderRefusal refusal={refusal} onClose={onClose} />;

  // From the touch itself, so the browser may ask for the notices.
  const accept = async () => {
    setPending(true);
    setFailed(false);
    try {
      const turned = await turnOn();
      if (turned === 'on' || turned === 'unanswered') onClose();
      else setRefusal(turned);
    } catch {
      setFailed(true);
    }
    setPending(false);
  };

  return (
    <ReminderSheet
      icon="notifications"
      title={t('dailyReminder.offer.title')}
      text={t('dailyReminder.offer.text')}
      onClose={onClose}
    >
      {failed && <InlineAlert>{t('roomErrors.unknown')}</InlineAlert>}
      <button
        type="button"
        className={styles.primary}
        disabled={pending}
        onClick={() => void accept()}
      >
        {t('dailyReminder.offer.turnOn')}
      </button>
      <Dialog.Close className={styles.secondary}>{t('dailyReminder.offer.notNow')}</Dialog.Close>
    </ReminderSheet>
  );
}

/** Why this device takes no notices, and what the player can do about it. */
export function DailyReminderRefusal({
  refusal,
  onClose,
}: {
  readonly refusal: ReminderRefusal;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const { icon, key } = REFUSALS[refusal];
  return (
    <ReminderSheet
      icon={icon}
      title={t(`dailyReminder.${key}.title`)}
      text={t(`dailyReminder.${key}.text`)}
      onClose={onClose}
    >
      <Dialog.Close className={styles.secondary}>{t('dailyReminder.close')}</Dialog.Close>
    </ReminderSheet>
  );
}

/** A sheet of the daily reminder: its symbol, its title, what it says and its buttons. */
function ReminderSheet({
  icon,
  title,
  text,
  onClose,
  children,
}: {
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={styles.sheet}>
          <div aria-hidden="true" className={sheet.handle} />
          <span className={styles.badge}>
            <Icon name={icon} size={26} />
          </span>
          <Dialog.Title className={sheet.title}>{title}</Dialog.Title>
          <Dialog.Description className={styles.text}>{text}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
