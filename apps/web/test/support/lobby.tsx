import { act, render } from '@testing-library/react';
import type { RoomStateDto } from '@thelever-app/protocol';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, useLocation } from 'react-router';
import { createI18n } from '../../src/i18n/i18n.ts';
import { LobbyScreen } from '../../src/lobby/lobby-screen.tsx';
import type { RoomApi } from '../../src/room/room-api.ts';
import { RoomApiProvider } from '../../src/room/room-api-context.tsx';
import { RoomProvider } from '../../src/room/room-provider.tsx';
import { SoundProvider } from '../../src/sound/sound-context.tsx';
import { SILENT } from '../../src/sound/sound-effects.ts';
import { soundPreference } from '../../src/sound/sound-preference.ts';
import { type AccountOptions, fakeSession, TestAccount } from './account.tsx';
import { fakeConnection } from './fake-connection.ts';
import { aRoom } from './room.ts';
import { fakeRoomApi } from './routing.tsx';

/** Two dilemmas of the catalog that suit the room, as the search finds them. */
export const FOUND: Awaited<ReturnType<RoomApi['searchDilemmas']>>['dilemmas'] = [
  {
    dilemmaId: 'test-dilemma-1',
    text: 'TestText1',
    minimumAge: 16,
    compromising: false,
    category: 'honesty',
    tags: ['family'],
    optionCount: 2,
  },
  {
    dilemmaId: 'test-dilemma-2',
    text: 'TestText2',
    minimumAge: 16,
    compromising: false,
    category: 'loyalty',
    tags: [],
    optionCount: 4,
  },
];

/** Luis is the one using the screen in the lobby of Ana. */
export const AS_LUIS = { playerId: 'test-luis-id' };

/** A device signed in to an account, as the lobby of a player with one sees it. */
export const SIGNED_IN: AccountOptions = {
  session: fakeSession({ email: async () => 'luis@example.com' }),
};

/** Where the screen went, with what the history keeps with it. */
function Location() {
  const { pathname, search, state } = useLocation();
  return (
    <span data-testid="location" data-state={JSON.stringify(state)}>
      {`${pathname}${search}`}
    </span>
  );
}

interface LobbyOptions {
  readonly account?: AccountOptions;
  /** The address of the lobby, with its query; that of the room by default. */
  readonly at?: string;
}

/** The lobby of the room as the screen of one of its players gets it. */
export async function renderLobby(
  room: RoomStateDto = aRoom(),
  api: RoomApi = fakeRoomApi(),
  { account = {}, at = '/rooms/test-room-id' }: LobbyOptions = {},
) {
  const i18n = await createI18n('es');
  const fake = fakeConnection();
  const rendered = render(
    <I18nextProvider i18n={i18n}>
      <RoomApiProvider api={api}>
        <TestAccount {...account}>
          <MemoryRouter initialEntries={[at]}>
            <SoundProvider effects={SILENT} preference={soundPreference()}>
              <RoomProvider connection={fake.connection} fallback={null} rejected={() => null}>
                <LobbyScreen />
              </RoomProvider>
            </SoundProvider>
            <Location />
          </MemoryRouter>
        </TestAccount>
      </RoomApiProvider>
    </I18nextProvider>,
  );
  act(() => fake.deliver(room));
  const location = () => rendered.getByTestId('location').textContent;
  const locationState = (): unknown =>
    JSON.parse(rendered.getByTestId('location').dataset.state ?? 'null');
  return { t: i18n.t, send: fake.connection.send, deliver: fake.deliver, location, locationState };
}
