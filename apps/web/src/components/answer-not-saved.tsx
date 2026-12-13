import { useTranslation } from 'react-i18next';
import { FailedNotice } from './failed-notice.tsx';

interface AnswerNotSavedProps {
  readonly onDismiss: () => void;
}

/** Over the screen when the server rejected an answer: the dilemma shows again without it. */
export function AnswerNotSaved({ onDismiss }: AnswerNotSavedProps) {
  const { t } = useTranslation();
  return <FailedNotice text={t('notices.answerNotSaved')} onDismiss={onDismiss} />;
}
