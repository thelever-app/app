import { useTranslation } from 'react-i18next';
import form from '../screens/form.module.css';

/** Whether it reads as an email: something, an at sign, a domain with a dot. */
export function isEmail(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
}

interface EmailFieldProps {
  readonly email: string;
  readonly onChange: (email: string) => void;
}

/** «Tu email»: the field the sign-in link is sent to, or that confirms it. */
export function EmailField({ email, onChange }: EmailFieldProps) {
  const { t } = useTranslation();
  return (
    <label className={form.field}>
      {t('account.email')}
      <input
        className={form.input}
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder={t('account.emailPlaceholder')}
        value={email}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
