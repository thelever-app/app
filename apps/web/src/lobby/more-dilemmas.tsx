import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import loading from '../components/loading.module.css';
import type { DilemmaSearch } from './use-dilemma-search.ts';
import sheet from './sheet.module.css';

/** Below the dilemmas found, the button that shows twenty more while there are, and why it could not. */
export function MoreDilemmas<T>({ search }: { readonly search: DilemmaSearch<T> }) {
  const { t } = useTranslation();
  if (search.status !== 'found' || !search.more) return null;
  return (
    <>
      {search.moreFailed && (
        <p role="alert" className={sheet.hint}>
          {t('pickDilemmas.moreFailed')}
        </p>
      )}
      <button
        type="button"
        className={sheet.more}
        disabled={search.loadingMore}
        onClick={search.more}
      >
        {search.loadingMore && (
          <span className={loading.spin}>
            <Icon name="progressActivity" size={20} />
          </span>
        )}
        {t('pickDilemmas.more')}
      </button>
    </>
  );
}
