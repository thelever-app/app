import type { FilterReasonDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import styles from '../moderation/moderation-notices.module.css';

/** One reason a dilemma was not saved or was rejected: why, on what facts, by which rule. */
export interface Reason {
  /** The rule of the filter, when the automatic filter decided it. */
  readonly rule?: FilterReasonDto['rule'] | undefined;
  readonly facts: string;
  /** The section of the terms of use it applies. */
  readonly section: string;
}

/** The name of the sheet, by what was turned down. */
const TITLES = {
  saving: 'myDilemmas.reasons.title',
  rejecting: 'myDilemmas.reasons.rejectedTitle',
  publishing: 'myDilemmas.reasons.notPublishedTitle',
  translation: 'myDilemmas.reasons.translationTitle',
  withdrawing: 'myDilemmas.reasons.withdrawnTitle',
} as const;

interface ReasonsSheetProps {
  /** Why it was not saved, by the filter; or why it was rejected, by the team. */
  readonly decidedBy: 'filter' | 'team';
  /** What was turned down, which names the sheet: the dilemma itself, unless it says otherwise. */
  readonly of?: 'saving' | 'publishing' | 'translation' | 'withdrawing' | undefined;
  readonly reasons: readonly Reason[];
  readonly onClose: () => void;
}

/**
 * The statement of reasons of a dilemma the filter or the team turned down: the reason, the facts
 * it rests on, the rule applied, who decided it and how to appeal.
 */
export function ReasonsSheet({ decidedBy, of, reasons, onClose }: ReasonsSheetProps) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.sheet} aria-describedby={undefined}>
          <div aria-hidden="true" className={styles.handle} />
          <Dialog.Title className={styles.title}>
            {t(TITLES[of ?? (decidedBy === 'filter' ? 'saving' : 'rejecting')])}
          </Dialog.Title>
          <ReasonList decidedBy={decidedBy} reasons={reasons} className={styles.reasons} />
          <p className={styles.appeal}>{t('moderationNotice.appeal')}</p>
          <button type="button" className={styles.understood} onClick={onClose}>
            {t('moderationNotice.understood')}
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface ReasonListProps {
  readonly decidedBy: 'filter' | 'team';
  readonly reasons: readonly Reason[];
  /** How each reason looks: in the sheet, or in a card of a screen. */
  readonly className: string | undefined;
}

/** Each reason with the facts it rests on, the rule applied and who decided it. */
export function ReasonList({ decidedBy, reasons, className }: ReasonListProps) {
  const { t } = useTranslation();
  return reasons.map((reason, index) => (
    <dl key={index} className={className}>
      {reason.rule && (
        <div>
          <dt>{t('moderationNotice.reasonLabel')}</dt>
          <dd>{t(`myDilemmas.reasons.rules.${reason.rule}`)}</dd>
        </div>
      )}
      <div>
        <dt>{t('moderationNotice.factsLabel')}</dt>
        <dd>{reason.facts}</dd>
      </div>
      <div>
        <dt>{t('moderationNotice.ruleLabel')}</dt>
        <dd>{t('moderationNotice.ruleValue', { rule: reason.section })}</dd>
      </div>
      <div>
        <dt>{t('moderationNotice.whoLabel')}</dt>
        <dd>
          {decidedBy === 'filter'
            ? t('myDilemmas.reasons.whoAutomatic')
            : t('myDilemmas.reasons.whoTeam')}
        </dd>
      </div>
    </dl>
  ));
}

/** The reasons of the filter, as the sheet shows them. */
export function filterReasons(reasons: readonly FilterReasonDto[]): Reason[] {
  return reasons.map(({ rule, facts, termsSection }) => ({ rule, facts, section: termsSection }));
}
