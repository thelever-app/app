import type { DatasetConsentDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../components/icon.tsx';
import sheet from '../components/sheet.module.css';
import settings from '../settings/settings.module.css';

/** What withdrawing each consent means, in the order the sheet tells it. */
const POINTS = {
  research: [
    ['research.withdraw.research.play', 'sportsEsports'],
    ['research.withdraw.research.licence', 'handshake'],
    ['research.withdraw.research.deleted', 'delete'],
  ],
  'commercial-licence': [
    ['research.withdraw.licence.play', 'sportsEsports'],
    ['research.withdraw.licence.future', 'outbox'],
    ['research.withdraw.licence.trained', 'modelTraining'],
  ],
} as const satisfies Record<DatasetConsentDto, readonly (readonly [string, IconName])[]>;

interface WithdrawSheetProps {
  readonly consent: DatasetConsentDto;
  readonly pending: boolean;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}

/** Before withdrawing the research consent, or the commercial licence consent alone: what it means. */
export function WithdrawSheet({ consent, pending, onConfirm, onClose }: WithdrawSheetProps) {
  const { t } = useTranslation();
  const texts = consent === 'research' ? 'research' : 'licence';
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={`${sheet.sheet} ${sheet.roomy}`}>
          <div aria-hidden="true" className={sheet.handle} />
          <Dialog.Title className={sheet.title}>
            {t(`research.withdraw.${texts}.title`)}
          </Dialog.Title>
          <div className={sheet.content} tabIndex={0}>
            <Dialog.Description asChild>
              <ul className={settings.points}>
                {POINTS[consent].map(([point, icon]) => (
                  <li key={point} className={settings.point}>
                    <span className={settings.pointIcon}>
                      <Icon name={icon} size={20} />
                    </span>
                    <p className={settings.pointText}>{t(point)}</p>
                  </li>
                ))}
              </ul>
            </Dialog.Description>
          </div>
          <div className={sheet.footer}>
            <button type="button" className={settings.dark} disabled={pending} onClick={onConfirm}>
              {t(`research.withdraw.${texts}.confirm`)}
            </button>
            <Dialog.Close className={sheet.secondary}>{t('research.withdraw.cancel')}</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
