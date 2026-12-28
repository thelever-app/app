import type { PublicDilemma } from '@thelever-app/dilemmas';
import { ORIGIN_PARAMETERS, pagePath } from '../addresses.ts';
import { type Html, html } from '../html.ts';
import type { SiteTexts } from '../texts/site-texts.ts';
import { assetPath } from '../serve/assets.ts';
import { icon } from './icons.ts';

/** Where the site is and what it links to, by environment. */
export interface SiteConfig {
  /** The origin of the public web, for canonical addresses and the sitemap: https://thelever.app. */
  readonly origin: string;
  /** Where the app is, before its paths; empty when it is on the same origin as the web. */
  readonly appBase: string;
  /** Who is behind TheLever, as the legal notice and the privacy policy name them. */
  readonly owner: Owner;
  /** The donation page of TheLever, which every page links to: outside the web, on Ko-fi. */
  readonly donationUrl: string;
  /** The publisher id of AdSense, whose meta tag lets Google verify the site; none until there is an account. */
  readonly adsenseClient?: string;
  /** The ad units of AdSense for the pages of the dilemmas; no ad at all until there are. */
  readonly adSlots?: AdSlots;
}

/** The ad units of the page of a dilemma: one for phones and two for wide screens. */
export interface AdSlots {
  /** 320 × 100, below the arguments. */
  readonly phone: string;
  /** 728 × 90, above the dilemma. */
  readonly top: string;
  /** 300 × 250, beside the arguments. */
  readonly side: string;
}

/** The publisher and the ad units of the environment, if it has both: only then there are ads. */
export function adsOf(config: SiteConfig): { client: string; slots: AdSlots } | undefined {
  return config.adsenseClient && config.adSlots
    ? { client: config.adsenseClient, slots: config.adSlots }
    : undefined;
}

/** Who is behind TheLever: given by the environment, never written in the repository. */
export interface Owner {
  readonly name: string;
  readonly taxId: string;
  readonly address: string;
}

/** A page of the public web in one language, before it is written out. */
export interface Page {
  readonly path: string;
  readonly language: string;
  readonly title: string;
  readonly description: string;
  /** The same page in each language it exists in, this one included. */
  readonly alternates: Readonly<Record<string, string>>;
  /** Whether search engines may index it. */
  readonly indexable: boolean;
  /** Whether it is the home, which draws its own logo and is what x-default points to. */
  readonly home?: boolean;
  readonly main: Html;
  /** The dilemma it shows, if it is the page of one. */
  readonly dilemma?: PublicDilemma;
}

/**
 * The image a chat shows of a link to the web: the one of the brand, without text to translate,
 * which the app serves on the same origin.
 */
const PREVIEW_IMAGE_PATH = '/sent-game-preview.png';

/** The languages of the web, each with its texts, in the order the menu shows them. */
export type Languages = ReadonlyMap<string, SiteTexts>;

/**
 * The whole document of a page: its head, the header with the logo, the languages and the way into
 * the app, and the footer.
 */
export function document(page: Page, languages: Languages, config: SiteConfig): Html {
  const texts = languages.get(page.language)!;
  const home = page.home === true;
  // Only the pages of the dilemmas show ads, and only Google's script sets cookies on them.
  const ads = page.dilemma ? adsOf(config) : undefined;
  return html`<!doctype html>
    <html lang="${page.language}">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${page.title}</title>
        <meta name="description" content="${page.description}" />
        ${page.indexable ? '' : html`<meta name="robots" content="noindex" />`}
        <link rel="canonical" href="${config.origin}${page.path}" />
        ${Object.entries(page.alternates).map(
          ([language, path]) =>
            html`<link rel="alternate" hreflang="${language}" href="${config.origin}${path}" />`,
        )}
        ${home ? html`<link rel="alternate" hreflang="x-default" href="${config.origin}/" />` : ''}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="TheLever.app" />
        <meta property="og:title" content="${page.title}" />
        <meta property="og:description" content="${page.description}" />
        <meta property="og:url" content="${config.origin}${page.path}" />
        <meta property="og:image" content="${config.origin}${PREVIEW_IMAGE_PATH}" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="TheLever.app" />
        <meta name="twitter:card" content="summary_large_image" />
        ${config.adsenseClient ? html`<meta name="google-adsense-account" content="${config.adsenseClient}" />` : ''}
        <link rel="icon" href="${assetPath('icon.svg')}" type="image/svg+xml" />
        <link rel="stylesheet" href="${assetPath('site.css')}" />
        ${PLAY_APP_SCRIPT} ${ads ? adScripts(ads.client) : ''}
      </head>
      <body>
        <header class="header${home ? ' at-home' : ''}">
          <a class="logo" href="/${page.language}/"
            ><img
              src="${assetPath('mascot-waving.svg')}"
              alt=""
              width="32"
              height="32"
            />TheLever.app</a
          >
          ${languageMenu(page, languages)}
          <a class="button primary header-play" href="${config.appBase}/app?lang=${page.language}"
            >${texts.home.play}</a
          >
        </header>
        <div class="stripe" aria-hidden="true"></div>
        <main class="main">${page.main}</main>
        <nav class="guides-links" aria-label="${texts.guidesHeading}">
          ${Object.values(texts.guides).map(
            ({ title }) => html`<a href="${pagePath(page.language, title)}">${title}</a>`,
          )}
        </nav>
        <footer class="footer" aria-label="${texts.footer.label}">
          <a href="${pagePath(page.language, texts.privacy.title)}">${texts.privacy.title}</a>
          <a href="${pagePath(page.language, texts.cookies.title)}">${texts.cookies.title}</a>
          <a href="${pagePath(page.language, texts.legalNotice.title)}"
            >${texts.legalNotice.title}</a
          >
          <a class="support-link" data-donation href="${config.donationUrl}"
            >${texts.support.link}</a
          >
          ${
            ads
              ? html`<button type="button" class="link" data-consent>
                  ${texts.footer.manageCookies}
                </button>`
              : ''
          }
        </footer>
        ${ads ? AD_UNITS : ''} ${originScript(config.appBase)}
      </body>
    </html> `;
}

/**
 * Inside the app of Google Play, whose rules on payments leave donations outside it in doubt, the
 * page hides every invitation to donate, which carries data-donation. Chrome says the app opened
 * the web only on the first page, so the tab remembers it for the rest, as the app does; not the
 * device, which the app shares with Chrome.
 */
const PLAY_APP_SCRIPT = html`<script>
  try {
    if (document.referrer.startsWith('android-app://app.thelever')) {
      sessionStorage.setItem('thelever.playApp', 'true');
    }
    if (sessionStorage.getItem('thelever.playApp') === 'true') {
      document.documentElement.classList.add('play-app');
    }
  } catch {}
</script>`;

/**
 * At the end of the page: when its address says where the visit came from, its links to other pages
 * of the web and to the app say it too, so the app records the first visit with it. Nothing is kept
 * on the device to know it.
 */
function originScript(appBase: string): Html {
  return html`<script>
    try {
      const visit = new URLSearchParams(location.search);
      const origin = '${ORIGIN_PARAMETERS.join(' ')}'.split(' ').filter((name) => visit.get(name));
      if (origin.length > 0) {
        document.querySelectorAll('a[href^="/"], a[href^="${appBase}/"]').forEach((link) => {
          const address = new URL(link.href);
          origin.forEach((name) => address.searchParams.set(name, visit.get(name)));
          link.href = address.href;
        });
      }
    } catch {}
  </script>`;
}

/** The menu of languages: each one takes to this same page in it, if it exists there. */
function languageMenu(page: Page, languages: Languages): Html {
  const texts = languages.get(page.language)!;
  return html`<details class="languages">
    <summary aria-label="${texts.languageMenu}">
      ${icon('translate')}<span aria-hidden="true">${page.language.toUpperCase()}</span>
    </summary>
    <div class="languages-sheet">
      <h2 class="languages-title">${texts.languageMenu}</h2>
      <ul>
        ${[...languages].map(([language, other]) => {
          const path = page.alternates[language] ?? `/${language}/`;
          return html`<li>
            <a
              href="${path}"
              hreflang="${language}"
              lang="${language}"
              ${language === page.language ? html` aria-current="page"` : ''}
              >${other.languageName}</a
            >
          </li>`;
        })}
      </ul>
    </div>
  </details>`;
}

/**
 * Before the script of Google, which reads it when it loads: a browser that sends Global Privacy
 * Control gets ads that are not personalised, whatever its owner accepted in the cookie manager.
 */
function adScripts(client: string): Html {
  return html`<script>
      if (navigator.globalPrivacyControl) {
        (window.adsbygoogle = window.adsbygoogle || []).requestNonPersonalizedAds = 1;
      }
    </script>
    <script
      async
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}"
      crossorigin="anonymous"
    ></script>`;
}

/**
 * At the end of the page: each ad unit the screen shows asks Google for its ad, and the ones the
 * width of the screen hides are taken out, so Google fills none of them. The button of the footer
 * opens the cookie manager of Google again, to change what was accepted.
 */
const AD_UNITS = html`<script>
  document.querySelectorAll('.ad').forEach((ad) => {
    if (ad.offsetParent === null) ad.remove();
    else (window.adsbygoogle = window.adsbygoogle || []).push({});
  });
  document.querySelector('[data-consent]').addEventListener('click', () => {
    window.googlefc = window.googlefc || {};
    window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
    window.googlefc.callbackQueue.push(() => window.googlefc.showRevocationMessage());
  });
</script>`;
