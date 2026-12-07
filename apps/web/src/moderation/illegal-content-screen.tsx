import { startTransition, useActionState, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import mascotWaving from '../assets/brand/mascot-waving.svg';
import { InlineAlert } from '../components/screen-note.tsx';
import { SubmitButton } from '../components/submit-button.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { codeOf } from '../screens/room-error.ts';
import { useAccessGate } from '../screens/use-access-gate.tsx';
import screen from '../screens/screen.module.css';
import form from '../screens/form.module.css';
import { SettingsHeader } from '../settings/settings-header.tsx';
import { CONTACT_PATH, openedFromApp } from '../settings/settings-paths.ts';
import styles from './illegal-content-screen.module.css';

/** What the last send gave: nothing yet, the notice received, or why it was not. */
type Sent =
  | { readonly step: 'writing'; readonly error?: 'invalid' | 'tooMany' | 'failed' }
  | { readonly step: 'received'; readonly withEmail: boolean };

/**
 * What the person writes, kept by the screen and sent from it, not from the form: React empties a
 * form after its action, and the person would lose it all when sending fails.
 */
interface Written {
  readonly reference: string;
  readonly explanation: string;
  readonly name: string;
  readonly email: string;
  readonly goodFaith: boolean;
}

const NOTHING_WRITTEN: Written = {
  reference: '',
  explanation: '',
  name: '',
  email: '',
  goodFaith: false,
};

/**
 * /denunciar: anyone, without the app and without its first access, sends a notice of illegal
 * content: the link or the code of the dilemma, or the room and the nickname, why it is illegal and,
 * if they want, their name and email, declaring that they act in good faith. They get the
 * acknowledgement on the screen and, with an email, there too. Opened from the contact of the
 * settings, it leads back there; opened from outside, it has the header of the public web.
 */
export function IllegalContentScreen() {
  const fromApp = openedFromApp(useLocation().state);
  // Each notice is a form of its own: another one starts empty.
  const [notice, setNotice] = useState(0);
  return (
    <IllegalContentForm
      key={notice}
      fromApp={fromApp}
      onAnother={() => setNotice((before) => before + 1)}
    />
  );
}

/** The header of the public web, for whoever opens the form from outside the app. */
function WebHeader() {
  return (
    <>
      <header className={styles.webHeader}>
        <a className={styles.brand} href="/">
          <img src={mascotWaving} alt="" width={32} height={32} />
          TheLever.app
        </a>
      </header>
      <div aria-hidden="true" className={styles.stripe} />
    </>
  );
}

/** One notice: what the person writes, and the acknowledgement once it is received. */
function IllegalContentForm({
  fromApp,
  onAnother,
}: {
  readonly fromApp: boolean;
  readonly onAnother: () => void;
}) {
  const { t, i18n } = useTranslation();
  const explanationHelp = useId();
  const nameHelp = useId();
  const emailHelp = useId();
  const api = useRoomApi();
  const { withAccess, accessCodeScreen } = useAccessGate();
  const [written, setWritten] = useState(NOTHING_WRITTEN);
  const write =
    (field: keyof Written) =>
    ({ target }: { target: HTMLInputElement | HTMLTextAreaElement }) =>
      setWritten((before) => ({
        ...before,
        [field]:
          target instanceof HTMLInputElement && target.type === 'checkbox'
            ? target.checked
            : target.value,
      }));
  const [sent, send, isPending] = useActionState(
    async (_before: Sent, notice: Written): Promise<Sent> => {
      const email = notice.email.trim();
      const name = notice.name.trim();
      try {
        const done = await withAccess(async () => {
          await api.sendIllegalContentNotice({
            reference: notice.reference.trim(),
            explanation: notice.explanation.trim(),
            ...(name && { name }),
            ...(email && { email }),
            language: deviceLanguage(i18n),
            goodFaith: true,
          });
          return true;
        });
        // Back from the access code: the form stays as the person left it.
        if (!done) return { step: 'writing' };
        return { step: 'received', withEmail: email !== '' };
      } catch (failure) {
        const code = codeOf(failure);
        if (code === 'too-many-notices' || code === 'too-many-requests') {
          return { step: 'writing', error: 'tooMany' };
        }
        if (code === 'invalid-notice' || code === 'invalid-message') {
          return { step: 'writing', error: 'invalid' };
        }
        return { step: 'writing', error: 'failed' };
      }
    },
    { step: 'writing' },
  );

  // In the app the title goes in its header, next to the way back; outside, below the web's.
  const top = (title: string) =>
    fromApp ? <SettingsHeader title={title} back={CONTACT_PATH} /> : <WebHeader />;
  const heading = (title: string) => !fromApp && <h1 className={styles.title}>{title}</h1>;

  if (sent.step === 'received') {
    return (
      <div className={screen.screen}>
        {top(t('illegalNotice.receivedTitle'))}
        <main className={styles.main}>
          {heading(t('illegalNotice.receivedTitle'))}
          <p role="status" className={styles.text}>
            {t('illegalNotice.receivedText')}{' '}
            {sent.withEmail ? t('illegalNotice.receivedEmail') : t('illegalNotice.receivedNoEmail')}
          </p>
          <p className={styles.text}>{t('illegalNotice.authorities')}</p>
          <button type="button" className={styles.another} onClick={onAnother}>
            {t('illegalNotice.another')}
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className={screen.screen}>
      {top(t('illegalNotice.title'))}
      <main className={styles.main}>
        {heading(t('illegalNotice.title'))}
        <p className={styles.text}>{t('illegalNotice.intro')}</p>
        <form
          className={form.form}
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(() => send(written));
          }}
        >
          <label className={form.field}>
            {t('illegalNotice.reference')}
            <input
              className={form.input}
              name="reference"
              value={written.reference}
              onChange={write('reference')}
              required
              maxLength={500}
              placeholder={t('illegalNotice.referencePlaceholder')}
            />
          </label>
          <div className={styles.withHelp}>
            <label className={form.field}>
              {t('illegalNotice.explanation')}
              <textarea
                className={`${form.input} ${styles.explanation}`}
                name="explanation"
                value={written.explanation}
                onChange={write('explanation')}
                required
                rows={4}
                maxLength={2000}
                aria-describedby={explanationHelp}
              />
            </label>
            <p id={explanationHelp} className={styles.help}>
              {t('illegalNotice.explanationHelp')}
            </p>
          </div>
          <div className={styles.withHelp}>
            <label className={form.field}>
              {t('illegalNotice.name')}
              <input
                className={form.input}
                name="name"
                value={written.name}
                onChange={write('name')}
                maxLength={100}
                autoComplete="name"
                aria-describedby={nameHelp}
              />
            </label>
            <p id={nameHelp} className={styles.help}>
              {t('illegalNotice.nameHelp')}
            </p>
          </div>
          <div className={styles.withHelp}>
            <label className={form.field}>
              {t('illegalNotice.email')}
              <input
                className={form.input}
                name="email"
                value={written.email}
                onChange={write('email')}
                type="email"
                maxLength={254}
                autoComplete="email"
                aria-describedby={emailHelp}
              />
            </label>
            <p id={emailHelp} className={styles.help}>
              {t('illegalNotice.emailHelp')}
            </p>
          </div>
          <label className={styles.goodFaith}>
            <input
              className={styles.check}
              type="checkbox"
              name="goodFaith"
              required
              checked={written.goodFaith}
              onChange={write('goodFaith')}
            />
            <span>{t('illegalNotice.goodFaith')}</span>
          </label>
          {sent.error && <InlineAlert>{t(`illegalNotice.${sent.error}`)}</InlineAlert>}
          <SubmitButton
            pending={isPending}
            text={isPending ? t('illegalNotice.sending') : t('illegalNotice.send')}
          />
          <p className={styles.note}>{t('illegalNotice.note')}</p>
        </form>
      </main>
      {accessCodeScreen}
    </div>
  );
}
