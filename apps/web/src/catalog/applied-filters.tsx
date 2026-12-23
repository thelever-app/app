import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { type AppliedFilter, appliedFilters, type CatalogFilters } from './catalog-filters.ts';
import styles from './catalog-filters.module.css';

interface AppliedFiltersProps {
  readonly filters: CatalogFilters;
  readonly onChange: (filters: CatalogFilters) => void;
  /** When the last one goes, for the focus to go on from somewhere. */
  readonly onNoneLeft: () => void;
}

/**
 * The filters set, over the list: tapping one takes it away, and the focus goes on to the one next
 * to it. Nothing without them.
 */
export function AppliedFilters({ filters, onChange, onNoneLeft }: AppliedFiltersProps) {
  const { t } = useTranslation();
  const applied = appliedFilters(filters);
  if (applied.length === 0) return null;
  return (
    <div className={styles.applied} role="group" aria-label={t('catalog.filters.applied')}>
      {applied.map((filter) => {
        const name = nameOf(filter, t);
        return (
          <button
            key={name}
            type="button"
            className={styles.appliedFilter}
            aria-label={t('catalog.filters.remove', { filter: name })}
            onClick={({ currentTarget }) => {
              const beside =
                currentTarget.nextElementSibling ?? currentTarget.previousElementSibling;
              if (beside instanceof HTMLElement) beside.focus();
              else onNoneLeft();
              onChange(filter.without);
            }}
          >
            {name}
            <Icon name="close" size={18} />
          </button>
        );
      })}
    </div>
  );
}

function nameOf(filter: AppliedFilter, t: TFunction): string {
  switch (filter.kind) {
    case 'tone':
      return t(`ambience.${filter.tone}.name`);
    case 'compromising':
      return filter.compromising === 'yes'
        ? t('catalog.filters.onlyCompromising')
        : t('catalog.filters.withoutCompromising');
    case 'unplayed':
      return t('catalog.filters.unplayedShort');
    case 'category':
      return t(`categories.${filter.category}`);
  }
}
