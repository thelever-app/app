import { useTranslation } from 'react-i18next';
import { ScreenHeader } from '../components/screen-header.tsx';

/** The header of a screen of the settings: the way back to where it was opened from, and its name. */
export function SettingsHeader({ title, back }: { readonly title: string; readonly back: string }) {
  const { t } = useTranslation();
  return <ScreenHeader back={back} backLabel={t('appSettings.back')} title={title} />;
}
