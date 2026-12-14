import type { DailyClassicDilemmaResponseDto } from '@thelever-app/protocol';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import mascotWaving from '../assets/brand/mascot-waving.svg';
import { optionColorOf } from '../components/distribution-bars.tsx';
import { today } from '../daily/device-day.ts';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useFittingText } from './fitting-text.ts';
import type { WidgetLinks } from './widget-links.ts';
import styles from './daily-widget.module.css';

/** The classic daily dilemma as the widget shows it: its question and its options, nothing more. */
export type DailyClassic = NonNullable<DailyClassicDilemmaResponseDto['dilemma']>;

type Loaded =
  | { readonly status: 'loading' }
  | { readonly status: 'found'; readonly dilemma: DailyClassic }
  | { readonly status: 'none' };

/**
 * The widget other websites embed: today's classic dilemma of the device and its options, each of
 * which opens it in the app, in a new tab, with that option chosen. It votes nothing and shows no
 * result: the vote is cast in the app, after the first access. A day without a dilemma, or when it
 * cannot be asked for, it says so and opens TheLever.
 */
export function DailyWidget({
  dailyClassic,
  links,
}: {
  readonly dailyClassic: (day: string, language: string) => Promise<DailyClassic | null>;
  readonly links: WidgetLinks;
}) {
  const { t, i18n } = useTranslation();
  const language = deviceLanguage(i18n);
  const day = useMemo(() => today(), []);
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const question = useRef<HTMLParagraphElement>(null);
  const text = loaded.status === 'found' ? loaded.dilemma.text : t('daily.none');
  useFittingText(question, loaded.status === 'loading' ? undefined : text);

  useEffect(() => {
    let active = true;
    dailyClassic(day, language).then(
      (dilemma) => active && setLoaded(dilemma ? { status: 'found', dilemma } : { status: 'none' }),
      () => active && setLoaded({ status: 'none' }),
    );
    return () => {
      active = false;
    };
  }, [dailyClassic, day, language]);

  return (
    <section
      className={styles.widget}
      data-testid="daily-widget"
      aria-label={t('widget.label')}
      aria-busy={loaded.status === 'loading'}
    >
      <div className={styles.stripe} aria-hidden="true" />
      <div className={styles.body}>
        <p className={styles.brand} data-testid="daily-widget-brand">
          <img className={styles.mascot} src={mascotWaving} alt="" />
          <span className={styles.name}>TheLever.app</span>
          <span className={styles.eyebrow}>{t('daily.title')}</span>
        </p>
        {loaded.status !== 'loading' && (
          <>
            <p ref={question} className={styles.question} data-testid="daily-widget-question">
              {text}
            </p>
            {loaded.status === 'found' ? (
              <>
                <p className={styles.hook}>{t('widget.hook')}</p>
                <div className={styles.options}>
                  {loaded.dilemma.options.map((option, index, all) => (
                    <a
                      key={option.optionId}
                      className={styles.option}
                      style={{ '--option': optionColorOf(index, all.length) } as CSSProperties}
                      href={links.option(option.optionId, loaded.dilemma.language)}
                      target="_blank"
                      rel="noopener"
                    >
                      {option.text}
                    </a>
                  ))}
                </div>
              </>
            ) : (
              <div className={styles.options}>
                <a
                  className={styles.option}
                  style={{ '--option': 'var(--color-ink)' } as CSSProperties}
                  href={links.home(language)}
                  target="_blank"
                  rel="noopener"
                >
                  {t('widget.play')}
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
