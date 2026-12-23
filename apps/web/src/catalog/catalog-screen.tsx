import type { ExploreCatalogResponseDto, SearchCatalogRequestDto } from '@thelever-app/protocol';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Bone } from '../components/bone.tsx';
import { FailedNotice } from '../components/failed-notice.tsx';
import { Icon } from '../components/icon.tsx';
import { TrackEndIllustration } from '../components/refusal-screen.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import { playedDilemmas } from '../game/played-dilemmas.ts';
import { deviceLanguage } from '../i18n/i18n.ts';
import { MoreDilemmas } from '../lobby/more-dilemmas.tsx';
import { type DilemmaSource, useDilemmaSearch } from '../lobby/use-dilemma-search.ts';
import { myDilemmaPath } from '../my-dilemmas/my-dilemmas.ts';
import { useGoHome } from '../navigation/app-history.ts';
import type { RoomApi } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';
import { AdBanner, type CatalogAds } from './ad-banner.tsx';
import { AppliedFilters } from './applied-filters.tsx';
import {
  appliedFilters,
  type CatalogFilters,
  filtersToSearch,
  NO_FILTERS,
} from './catalog-filters.ts';
import { CatalogFiltersSheet } from './catalog-filters-sheet.tsx';
import { CatalogRowsLoading } from './catalog-loading.tsx';
import { catalogDilemmaPath } from './catalog-paths.ts';
import { DilemmaMarks } from './dilemma-marks.tsx';
import { useCatalogOpened } from './use-catalog-opened.ts';
import { type CatalogOrder, useCatalogView } from './use-catalog-view.ts';
import styles from './catalog.module.css';

/** A dilemma as a row of the catalog shows it. */
export type CatalogRow = ExploreCatalogResponseDto['dilemmas'][number];

const ORDERS: readonly CatalogOrder[] = ['best', 'newest'];

/** The longest text the room server looks for. */
const MAXIMUM_TYPED = 100;

/** Among the best rated, a banner after every 8 dilemmas, never after the last one. */
export const DILEMMAS_PER_AD = 8;

/** The catalog in the language of the device, in that order and with those filters. */
function catalogSource(
  api: RoomApi,
  language: SearchCatalogRequestDto['language'],
  order: CatalogOrder,
  filters: CatalogFilters,
): DilemmaSource<CatalogRow> {
  const filtered = filtersToSearch(filters, playedDilemmas);
  return {
    key: JSON.stringify([language, order, filters]),
    search: ({ q, after }) =>
      api.searchCatalog({
        language,
        order,
        ...filtered,
        ...(q && { q }),
        ...(after && { after }),
      }),
  };
}

interface CatalogScreenProps {
  /** The ad unit of the banners; none where there are no ads, as locally or in the app of Google Play. */
  readonly ads?: CatalogAds | undefined;
}

/**
 * /catalog: the public dilemmas in the language of the device, the best rated first or the most
 * recent, searched by text and tags and narrowed by filters, which stay over the list. Each row
 * says what it is, and the player likes it there, or opens its detail; their own ones are marked
 * and open their page. Among the best rated, a banner after every 8 dilemmas.
 */
export function CatalogScreen({ ads }: CatalogScreenProps) {
  const { t, i18n } = useTranslation();
  const goHome = useGoHome();
  const api = useRoomApi();
  useCatalogOpened();
  const language = deviceLanguage(i18n);
  const [{ order, text, filters }, changeView] = useCatalogView();
  const filtersButton = useRef<HTMLButtonElement>(null);
  const [sorting, setSorting] = useState(false);
  const source = useMemo(
    () => catalogSource(api, language, order, filters),
    [api, language, order, filters],
  );
  const search = useDilemmaSearch(source, { text });
  // What the player liked or took back here, over what the catalog said.
  const [likes, setLikes] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [failed, setFailed] = useState(false);
  const found = search.status === 'failed' ? [] : search.dilemmas;
  const lastShown = search.status === 'found' && !search.more ? found.length : Infinity;

  const like = (dilemma: CatalogRow, liked: boolean) => {
    setLikes((current) => new Map(current).set(dilemma.dilemmaId, liked));
    api.likeFromCatalog(dilemma.dilemmaId, liked).catch(() => {
      setLikes((current) => new Map(current).set(dilemma.dilemmaId, !liked));
      setFailed(true);
    });
  };

  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <header className={styles.top}>
        <div className={styles.titleRow}>
          <button
            type="button"
            className={styles.back}
            aria-label={t('home.back')}
            onClick={() => goHome()}
          >
            <Icon name="arrowBack" />
          </button>
          <h1 className={styles.title}>{t('catalog.title')}</h1>
        </div>
        <label className={styles.searchField}>
          <Icon name="search" size={22} />
          <input
            type="search"
            className={styles.searchInput}
            aria-label={t('catalog.search')}
            placeholder={t('catalog.searchPlaceholder')}
            maxLength={MAXIMUM_TYPED}
            value={text}
            onChange={(event) => changeView({ text: event.target.value })}
          />
        </label>
      </header>
      <main className={styles.main} aria-busy={search.status === 'searching'}>
        {search.status === 'failed' && (
          <p role="alert" className={styles.caption}>
            {t('roomErrors.unknown')}
          </p>
        )}
        <div className={styles.bar}>
          <CatalogFiltersSheet
            ref={filtersButton}
            filters={filters}
            total={search.status === 'found' ? search.total : undefined}
            onOpen={() => setSorting(false)}
            onChange={(changed) => changeView({ filters: changed })}
          />
          <button
            type="button"
            className={styles.sort}
            aria-haspopup="menu"
            aria-expanded={sorting}
            onClick={() => setSorting(!sorting)}
          >
            <Icon name="swapVert" size={18} />
            {t(`catalog.order.${order}`)}
          </button>
          {sorting && (
            <div role="menu" className={styles.sortMenu}>
              {ORDERS.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="menuitemradio"
                  aria-checked={order === option}
                  className={styles.sortOption}
                  onClick={() => {
                    changeView({ order: option });
                    setSorting(false);
                  }}
                >
                  <Icon name="check" size={20} />
                  {t(`catalog.order.${option}`)}
                </button>
              ))}
            </div>
          )}
        </div>
        <AppliedFilters
          filters={filters}
          onChange={(changed) => changeView({ filters: changed })}
          onNoneLeft={() => filtersButton.current?.focus()}
        />
        {search.status === 'searching' && (
          <span className={styles.count}>
            <Bone width="72px" height={12} />
          </span>
        )}
        {search.status === 'found' && found.length > 0 && (
          <span className={styles.count} data-testid="catalog-count">
            {search.total !== undefined && t('catalog.count', { count: search.total })}
          </span>
        )}
        {search.status === 'searching' && found.length === 0 && <CatalogRowsLoading />}
        {found.length > 0 && (
          <ul
            className={styles.rows}
            aria-label={t('catalog.list')}
            data-stale={search.status === 'searching' || undefined}
          >
            {found.map((dilemma, at) => {
              const liked = likes.get(dilemma.dilemmaId) ?? dilemma.liked !== null;
              const position = at + 1;
              return (
                <CatalogItem
                  key={dilemma.dilemmaId}
                  dilemma={dilemma}
                  liked={liked}
                  onLike={() => like(dilemma, !liked)}
                  after={
                    ads &&
                    order === 'best' &&
                    position % DILEMMAS_PER_AD === 0 &&
                    position < lastShown && <AdBanner ads={ads} />
                  }
                />
              );
            })}
          </ul>
        )}
        {search.status === 'found' && found.length === 0 && (
          <div className={styles.empty}>
            <TrackEndIllustration />
            <p className={styles.emptyTitle}>
              {text.trim()
                ? t('catalog.emptyTitle', { text: text.trim() })
                : t('catalog.emptyFilter')}
            </p>
            {appliedFilters(filters).length > 0 ? (
              <button
                type="button"
                className={styles.clear}
                onClick={() => {
                  filtersButton.current?.focus();
                  changeView({ filters: NO_FILTERS });
                }}
              >
                {t('catalog.filters.clear')}
              </button>
            ) : (
              <p className={styles.emptyText}>{t('catalog.emptyText')}</p>
            )}
          </div>
        )}
        <MoreDilemmas search={search} />
      </main>
      {failed && <FailedNotice onDismiss={() => setFailed(false)} />}
    </div>
  );
}

interface CatalogItemProps {
  readonly dilemma: CatalogRow;
  readonly liked: boolean;
  readonly onLike: () => void;
  /** What goes below it: the banner, after every 8 of the best rated. */
  readonly after: ReactNode;
}

/** A row of the catalog: its text, category and options, its marks, and «Buen dilema» but on one's own. */
function CatalogItem({ dilemma, liked, onLike, after }: CatalogItemProps) {
  const { t } = useTranslation();
  return (
    <>
      <li className={styles.row} data-testid="catalog-dilemma">
        <Link
          className={styles.rowLink}
          to={
            dilemma.own ? myDilemmaPath(dilemma.originalId) : catalogDilemmaPath(dilemma.publicId)
          }
        >
          <span className={styles.rowText}>
            <DilemmaText text={dilemma.text} personInTheGap={t('pickDilemmas.someone')} />
          </span>
          <span className={styles.caption}>
            {[
              t(`categories.${dilemma.category}`),
              t('pickDilemmas.options', { count: dilemma.optionCount }),
            ].join(' · ')}
          </span>
          <DilemmaMarks
            forAdults={dilemma.minimumAge === 18}
            compromising={dilemma.compromising}
            own={dilemma.own}
          />
        </Link>
        {!dilemma.own && (
          <button
            type="button"
            className={styles.like}
            aria-pressed={liked}
            aria-label={t('catalog.like')}
            disabled={dilemma.liked === 'game'}
            onClick={onLike}
          >
            <Icon name={liked ? 'thumbUpFilled' : 'thumbUp'} size={22} />
          </button>
        )}
      </li>
      {after}
    </>
  );
}
