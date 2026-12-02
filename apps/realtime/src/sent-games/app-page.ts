/** How long the hosting has to answer with the page of the app. */
const FETCH_TIMEOUT_MS = 5000;

/** The page of the web app, as the web serves it, for a route of the server to answer with. */
export interface AppPage {
  html(): Promise<string>;
}

/**
 * The page of the app as the hosting of the web serves it now, read on each request: after a
 * deploy, the page of before would point at scripts that are gone.
 */
export class FetchedAppPage implements AppPage {
  readonly #url: string;

  constructor(url: string) {
    this.#url = url;
  }

  async html(): Promise<string> {
    // A hosting that does not answer must not hold the link open for as long as the platform lets it.
    const response = await fetch(this.#url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`The page of the app answered ${response.status}`);
    return response.text();
  }
}
