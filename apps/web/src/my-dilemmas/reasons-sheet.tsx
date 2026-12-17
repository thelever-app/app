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

interface ReasonsSheetProps {
  /** Why it was not saved, by the filter; or why it was rejected, by the team. */
  readonly decidedBy: 'filter' | 'team';
  /** Whether the team withdrew it after reports, rather than rejecting it. */
  readonly withdrawn?: boolean;
  readonly reasons: readonly Reason[];
  readonly onClose: () => void;
}

/**
 * The statement of reasons of a dilemma the filter or the team turned down: the reason, the facts
 * it rests on, the rule applied, who decided it and how to appeal.
 */
export function ReasonsSheet({
  decidedBy,
  withdrawn = false,
  reasons,
  onClose,
}: ReasonsSheetProps) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.sheet} aria-describedby={undefined}>
          <div aria-hidden="true" className={styles.handle} />
          <Dialog.Title className={styles.title}>
            {decidedBy === 'filter'
              ? t('myDilemmas.reasons.title')
              : withdrawn
                ? t('myDilemmas.reasons.withdrawnTitle')
                : t('myDilemmas.reasons.rejectedTitle')}
          </Dialog.Title>
          {reasons.map((reason, index) => (
            <dl key={index} className={styles.reasons}>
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
          ))}
          <p className={styles.appeal}>{t('moderationNotice.appeal')}</p>
          <button type="button" className={styles.understood} onClick={onClose}>
            {t('moderationNotice.understood')}
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The reasons of the filter, as the sheet shows them. */
export function filterReasons(reasons: readonly FilterReasonDto[]): Reason[] {
  return reasons.map(({ rule, facts, termsSection }) => ({ rule, facts, section: termsSection }));
}
