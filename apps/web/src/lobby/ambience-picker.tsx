import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { AdultsBadge } from '../components/adults-badge.tsx';
import { Icon } from '../components/icon.tsx';
import { Switch } from '../components/switch.tsx';
import { VariantBadges } from '../components/variant-badges.tsx';
import { AMBIENCE_ICONS, ambienceWith, type Tone, TONES } from './ambiences.ts';
import styles from './ambience-picker.module.css';

interface AmbiencePickerProps {
  /** The tone chosen, if any: none before choosing, or with a configuration that is no ambience. */
  readonly tone: Tone | undefined;
  /** Whether the switch «Sin filtros» is on, which makes each tone its no filter ambience. */
  readonly noFilter: boolean;
  readonly onTone: (tone: Tone) => void;
  readonly onNoFilter: (on: boolean) => void;
  /** Why the tone cannot be chosen, if it cannot: the spicy one, for someone under 18. */
  readonly toneLocked?: (tone: Tone) => string | undefined;
  /** Why the switch cannot be turned on, if it cannot: too few people for an anonymous game. */
  readonly noFilterLocked?: string | undefined;
  /** Cards with an example dilemma, where the ambience is chosen; options, in the settings. */
  readonly size: 'card' | 'option';
  /** The accessible name of the tones. */
  readonly label: string;
  /**
   * Inside a form with an action, which React resets once it ends, and a checked input goes back
   * to its default: the inputs carry the choice there, and tell it with their change.
   */
  readonly uncontrolled?: boolean;
}

/**
 * The four ambiences as two tones and a switch: Classic or Spicy, and «Sin filtros», which makes
 * either the anonymous one with compromising questions. Each tone shows the ambience it would be:
 * its players, a dark eye in the corner of its symbol if it has no filter, which is read out as
 * «Anónimo», and «+18» if it is spicy.
 */
export function AmbiencePicker({
  tone,
  noFilter,
  onTone,
  onNoFilter,
  toneLocked = () => undefined,
  noFilterLocked,
  size,
  label,
  uncontrolled = false,
}: AmbiencePickerProps) {
  const { t } = useTranslation();
  const name = useId();
  const checkedOf = (on: boolean) => (uncontrolled ? { defaultChecked: on } : { checked: on });
  return (
    <div className={styles.picker}>
      <div role="radiogroup" aria-label={label} className={styles.tones}>
        {TONES.map((option) => {
          const locked = toneLocked(option);
          const chosen = tone === option && locked === undefined;
          const ambience = ambienceWith(option, noFilter);
          return (
            <label
              key={option}
              className={styles.tone}
              data-size={size}
              data-locked={locked !== undefined || undefined}
            >
              <input
                className={styles.radio}
                type="radio"
                name={name}
                value={option}
                disabled={locked !== undefined}
                {...checkedOf(chosen)}
                onChange={() => onTone(option)}
              />
              <span className={styles.icon}>
                <Icon
                  name={locked ? 'lock' : AMBIENCE_ICONS[ambience]}
                  size={size === 'card' ? 22 : 20}
                />
                {noFilter && !locked && (
                  <span className={styles.noFilterMark} aria-hidden data-testid="no-filter-mark">
                    <Icon name="visibilityOff" size={size === 'card' ? 12 : 11} />
                  </span>
                )}
              </span>
              <span className={styles.text}>
                <span className={styles.head}>
                  <span className={styles.name}>{t(`ambience.${option}.name`)}</span>
                  {noFilter && !locked && (
                    <span className={styles.hidden}>{t('badges.anonymous')}</span>
                  )}
                  <VariantBadges
                    variant={noFilter ? 'anonymous' : 'nominal'}
                    off={locked !== undefined}
                  />
                  {option === 'spicy' && <AdultsBadge off={locked !== undefined} />}
                </span>
                {size === 'card' ? (
                  <>
                    <span data-testid="ambience-line">{t(`ambience.${option}.line`)}</span>
                    <span className={styles.note}>
                      {locked ??
                        t(
                          noFilter
                            ? `ambience.${option}.exampleNoFilter`
                            : `ambience.${option}.example`,
                        )}
                    </span>
                  </>
                ) : (
                  <span className={styles.line}>{locked ?? t(`ambience.${option}.line`)}</span>
                )}
              </span>
              {!locked && (
                <span className={styles.mark}>
                  <Icon name={chosen ? 'checkCircle' : 'radioUnchecked'} />
                </span>
              )}
            </label>
          );
        })}
      </div>
      <label className={styles.noFilter} data-locked={noFilterLocked !== undefined || undefined}>
        <span className={styles.text}>
          <span className={styles.head}>
            <span className={styles.noFilterName}>{t('ambience.noFilter.name')}</span>
            <VariantBadges variant="anonymous" off={noFilterLocked !== undefined} />
          </span>
          <span className={styles.line}>{t('ambience.noFilter.line')}</span>
          {noFilterLocked && <span className={styles.note}>{noFilterLocked}</span>}
        </span>
        <Switch
          {...checkedOf(noFilter)}
          disabled={noFilterLocked !== undefined}
          onChange={(event) => onNoFilter(event.target.checked)}
        />
      </label>
    </div>
  );
}
