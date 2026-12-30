import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { SettingsHeader } from '../settings/settings-header.tsx';
import { SETTINGS_PATH } from '../settings/settings-paths.ts';
import { useResearchConsent } from './research-consent-context.tsx';
import { ResearchQuestion } from './research-question.tsx';

/**
 * /settings/research: the research question with its boxes as the person left them, to give or
 * withdraw each consent. Only for adults: who is under 18 has nothing to answer here.
 */
export function ResearchScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { research } = useResearchConsent();
  if (!research) return <Navigate to={SETTINGS_PATH} replace />;
  return (
    <ResearchQuestion
      research={research}
      moment="settings"
      header={<SettingsHeader title={t('appSettings.research')} back={SETTINGS_PATH} />}
      onDone={() => void navigate(SETTINGS_PATH)}
    />
  );
}
