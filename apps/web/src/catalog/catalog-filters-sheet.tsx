import { Dialog } from 'radix-ui';
import { type ReactNode, type Ref, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import sheet from '../components/sheet.module.css';
import { Switch } from '../components/switch.tsx';
import { useUnderEighteen } from '../first-access/device-age.tsx';
import { TONES } from '../lobby/ambiences.ts';
import { CATEGORIES } from '../lobby/categories.ts';
import {
  appliedFilters,
  type CatalogFilters,
  NO_FILTERS,
  withCategory,
} from './catalog-filters.ts';
import styles from './catalog-filters.module.css';

interface CatalogFiltersSheetProps {
  /** The button that opens it. */
  readonly ref: Ref<HTMLButtonElement>;
  readonly filters: CatalogFilters;
  /** How many dilemmas match them; none while it is being searched. */
  readonly total: number | undefined;
  readonly onOpen: () => void;
  readonly onChange: (filters: CatalogFilters) => void;
}

/**
 * «Filtros», with how many are set, and the sheet it opens. Each filter searches as it is chosen,
 * so the way on says how many dilemmas there are to see. Whoever is under 18 has no tone to choose.
 */
export function CatalogFiltersSheet({
  ref,
  filters,
  total,
  onOpen,
  onChange,
}: CatalogFiltersSheetProps) {
  const { t } = useTranslation();
  const underEighteen = useUnderEighteen();
  const unplayedId = useId();
  const categoriesId = useId();
  const count = appliedFilters(filters).length;

  return (
    <Dialog.Root onOpenChange={(open) => open && onOpen()}>
      <Dialog.Trigger ref={ref} className={styles.open} data-applied={count > 0 || undefined}>
        <Icon name="tune" size={20} />
        {t('catalog.filters.title')}
        {count > 0 && <span className={styles.count}>{count}</span>}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={`${sheet.sheet} ${sheet.roomy}`} aria-describedby={undefined}>
          <div aria-hidden="true" className={sheet.handle} />
          <div className={sheet.top}>
            <Dialog.Title className={sheet.title}>{t('catalog.filters.title')}</Dialog.Title>
            <Dialog.Close className={sheet.close} aria-label={t('catalog.filters.close')}>
              <Icon name="close" />
            </Dialog.Close>
          </div>
          <div className={`${sheet.content} ${styles.content}`}>
            {!underEighteen && (
              <Choice
                label={t('catalog.filters.tone')}
                options={[
                  ['any', t('catalog.filters.any')],
                  ...TONES.map((tone) => [tone, t(`ambience.${tone}.name`)] as const),
                ]}
                value={filters.tone}
                onChange={(tone) => onChange({ ...filters, tone })}
              />
            )}
            <Choice
              label={t('catalog.filters.compromising')}
              options={[
                ['any', t('catalog.filters.any')],
                ['no', t('catalog.filters.exclude')],
                ['yes', t('catalog.filters.only')],
              ]}
              value={filters.compromising}
              onChange={(compromising) => onChange({ ...filters, compromising })}
            />
            <label className={styles.switch} htmlFor={unplayedId}>
              <span className={styles.switchLabel}>{t('catalog.filters.unplayed')}</span>
              <Switch
                id={unplayedId}
                checked={filters.unplayed}
                onChange={(event) => onChange({ ...filters, unplayed: event.target.checked })}
              />
            </label>
            <div className={styles.group} role="group" aria-labelledby={categoriesId}>
              <span id={categoriesId} className={styles.legend}>
                {t('pickDilemmas.categories')}
              </span>
              <div className={styles.categories}>
                {CATEGORIES.map((category) => {
                  const chosen = filters.categories.includes(category);
                  return (
                    <button
                      key={category}
                      type="button"
                      className={styles.category}
                      aria-pressed={chosen}
                      onClick={() => onChange(withCategory(filters, category, !chosen))}
                    >
                      {t(`categories.${category}`)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className={`${sheet.footer} ${styles.footer}`}>
            {count > 0 && (
              <button
                type="button"
                className={sheet.secondary}
                onClick={() => onChange(NO_FILTERS)}
              >
                {t('catalog.filters.clear')}
              </button>
            )}
            <Dialog.Close className={sheet.primary}>
              {total === undefined
                ? t('catalog.filters.seeSome')
                : total === 0
                  ? t('catalog.filters.seeNone')
                  : t('catalog.filters.see', { count: total })}
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface ChoiceProps<T extends string> {
  readonly label: string;
  /** Each option with its text, in the order the sheet offers them. */
  readonly options: readonly (readonly [T, string])[];
  readonly value: T;
  readonly onChange: (value: T) => void;
}

/** One of three, as the segmented control of the design. */
function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>): ReactNode {
  const name = useId();
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.segmented}>
        {options.map(([option, text]) => (
          <label key={option} className={styles.segment}>
            <input
              type="radio"
              name={name}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
