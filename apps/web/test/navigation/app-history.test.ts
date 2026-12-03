import { describe, expect, it } from 'vitest';
import { homeUnderTheLink } from '../../src/navigation/app-history.ts';

/** A history of the browser, with the entries it was given. */
function fakeHistory(state: unknown = null) {
  const entries: { state: unknown; url: string }[] = [];
  const history = {
    state,
    replaceState(next: unknown, _unused: string, url: string) {
      entries.splice(entries.length - 1, 1, { state: next, url });
      history.state = next;
    },
    pushState(next: unknown, _unused: string, url: string) {
      entries.push({ state: next, url });
      history.state = next;
    },
  };
  entries.push({ state, url: '' });
  return { history: history as unknown as History, entries };
}

function at(pathname: string, search = ''): Location {
  return { pathname, search, hash: '' } as Location;
}

describe('homeUnderTheLink', () => {
  it('should leave the home under a link that opens the app on another page', () => {
    // Arrange
    const { history, entries } = fakeHistory();
    const storage = new Map<string, string>();

    // Act
    homeUnderTheLink(history, at('/sent/abc', '?x=1'), {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
    } as Storage);

    // Assert
    expect(entries.map(({ url }) => url)).toEqual(['/app', '/sent/abc?x=1']);
    expect(JSON.parse(storage.get('thelever.historyPaths')!)).toEqual({ 0: '/app' });
  });

  it('should leave the history as it is on the home, and on a reload', () => {
    // Arrange
    const home = fakeHistory();
    const reloaded = fakeHistory({ idx: 3 });

    // Act
    homeUnderTheLink(home.history, at('/app'), sessionStorage);
    homeUnderTheLink(reloaded.history, at('/sent/abc'), sessionStorage);

    // Assert
    expect(home.entries).toHaveLength(1);
    expect(reloaded.entries).toHaveLength(1);
  });
});
