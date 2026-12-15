import { GAP_MARKER } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import sheet from '../lobby/sheet.module.css';
import styles from './send-dilemma-sheet.module.css';

/** A dilemma the player played, as the game has it: the gap still marked. */
export interface PlayedDilemma {
  readonly dilemmaId: string;
  readonly text: string;
}

interface SendDilemmaSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly dilemmas: readonly PlayedDilemma[];
  readonly onChoose: (dilemma: PlayedDilemma) => void;
}

/** «Elige un dilema»: the dilemmas the player played, in their order, to send one to another group. */
export function SendDilemmaSheet({
  open,
  onOpenChange,
  dilemmas,
  onChoose,
}: SendDilemmaSheetProps) {
  const { t } = useTranslation();
  const someone = t('pickDilemmas.someone');

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={`${sheet.sheet} ${sheet.roomy}`} aria-describedby={undefined}>
          <div aria-hidden="true" className={sheet.handle} />
          <Dialog.Title className={sheet.title}>{t('end.sendDilemma.title')}</Dialog.Title>
          <ul className={styles.list}>
            {dilemmas.map((dilemma, index) => (
              <li key={dilemma.dilemmaId}>
                <button type="button" className={styles.dilemma} onClick={() => onChoose(dilemma)}>
                  <span aria-hidden="true" className={styles.number}>
                    {index + 1}
                  </span>
                  <span className={styles.text}>
                    {dilemma.text.replaceAll(GAP_MARKER, someone)}
                  </span>
                  <Icon name="chevronRight" size={22} />
                </button>
              </li>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
