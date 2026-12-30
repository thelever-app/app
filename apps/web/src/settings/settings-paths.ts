/** The addresses of the settings: the screen and the ones it opens. */
export const SETTINGS_PATH = '/settings';
export const FUNDING_PATH = '/settings/funding';
export const RESEARCH_PATH = '/settings/research';
export const CREDITS_PATH = '/settings/credits';
export const NOTICES_PATH = '/settings/credits/notices';
export const CONTACT_PATH = '/settings/contact';

/** The web form of illegal content, which anyone opens without the app: no first access before it. */
export const ILLEGAL_CONTENT_PATH = '/denunciar';

/** What the history keeps with the web form when the app opens it, so the form leads back to it. */
export const FROM_APP = { fromApp: true } as const;

/** Whether the state of an entry of the history says the app opened it. */
export function openedFromApp(state: unknown): boolean {
  return (state as Partial<typeof FROM_APP> | null)?.fromApp === true;
}

/** Where users and authorities write, also to appeal a decision of moderation. */
export const CONTACT_EMAIL = 'privacidad@thelever.app';

/** Where the app keeps its source code, as the AGPL-3.0 asks to offer whoever uses it over a network. */
export const SOURCE_CODE_URL = 'https://github.com/thelever-app/app';

/** Settings › Privacy and data: the permissions, and the data with the code for requests by email. */
export const PERMISSIONS_PATH = '/settings/permissions';
export const YOUR_DATA_PATH = '/settings/your-data';
