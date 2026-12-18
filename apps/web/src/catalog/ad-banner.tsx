import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { personalisesAds } from '../first-access/cookie-consent.ts';
import styles from './catalog.module.css';

/** The publisher and the ad unit the catalog shows its banners with. */
export interface CatalogAds {
  readonly client: string;
  readonly slot: string;
}

const ADSENSE_SCRIPT = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

declare global {
  interface Window {
    adsbygoogle?: { push: (request: object) => void; requestNonPersonalizedAds?: number };
  }
}

/**
 * Loads AdSense once, as the public web does: not personalised unless the device kept that its
 * adult accepted it, with no Global Privacy Control.
 */
function loadAdSense(client: string): void {
  if (document.querySelector(`script[src^="${ADSENSE_SCRIPT}"]`)) return;
  const queue = (window.adsbygoogle ??= [] as unknown as NonNullable<Window['adsbygoogle']>);
  if (!personalisesAds()) queue.requestNonPersonalizedAds = 1;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `${ADSENSE_SCRIPT}?client=${encodeURIComponent(client)}`;
  document.head.append(script);
}

/** A banner of AdSense between the rows of the catalog, 320 × 100, labelled as an ad. */
export function AdBanner({ ads }: { readonly ads: CatalogAds }) {
  const { t } = useTranslation();
  // Asked once, though the effect runs twice in development: AdSense fills an ad unit only once.
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    loadAdSense(ads.client);
    (window.adsbygoogle ??= [] as unknown as NonNullable<Window['adsbygoogle']>).push({});
  }, [ads.client]);

  return (
    <li className={styles.ad} aria-label={t('catalog.ad')} data-testid="catalog-ad">
      <span className={styles.adLabel} aria-hidden="true">
        {t('catalog.ad')}
      </span>
      <ins
        className="adsbygoogle"
        style={{ display: 'inline-block', width: 320, height: 100 }}
        data-ad-client={ads.client}
        data-ad-slot={ads.slot}
      />
    </li>
  );
}
