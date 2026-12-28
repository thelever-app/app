import type { LobbyRoundDto } from '@thelever-app/protocol';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { soundPreference } from '../../src/sound/sound-preference.ts';
import { fakeSession } from '../support/account.tsx';
import { AS_LUIS, FOUND, renderLobby, SIGNED_IN } from '../support/lobby.tsx';
import { aRoom, DEFAULT_ROUNDS } from '../support/room.ts';
import { fakeRoomApi } from '../support/routing.tsx';

/** Round 1 has La palanca, which the player who sees it put; round 2 is random; round 3 is new. */
const MIXED_ROUNDS: LobbyRoundDto[] = [
  {
    roundId: 1,
    origin: 'specific',
    putBy: 'you',
    dilemma: { dilemmaId: 'test-dilemma-9', text: 'La palanca', hasGap: false },
    hasGap: false,
  },
  {
    roundId: 2,
    origin: 'random',
    categories: null,
    content: { age: 'any', compromising: 'any' },
    withoutNewDilemmas: false,
  },
  { roundId: 3, origin: 'new', putBy: null, dilemma: null, hasGap: false },
];

/** The same rounds, with round 3 specific and without a dilemma yet. */
const TO_CHOOSE: LobbyRoundDto[] = [
  ...MIXED_ROUNDS.slice(0, 2),
  { roundId: 3, origin: 'specific', putBy: null, dilemma: null, hasGap: false },
];

/** What the filter makes of a dilemma it lets through. */
const APPROVED = {
  verdict: 'approved' as const,
  reasons: [],
  classification: {
    category: 'honesty' as const,
    tags: ['dinero'],
    language: 'es' as const,
    minimumAge: 16 as const,
    compromising: false,
    scale: 'everyday' as const,
    type: 'standard' as const,
    fixedOrder: false,
  },
  corrected: null,
  adultsOnlyForAMinor: false,
};

/** The line each round of the lobby reads folded, in order. */
function summaries(t: Awaited<ReturnType<typeof renderLobby>>['t'], count: number): string[] {
  const rounds = screen.getByRole('region', { name: t('lobby.rounds.title', { count }) });
  return within(rounds)
    .getAllByTestId('round-summary')
    .map((line) => line.textContent ?? '');
}

/** The head of a round, which folds and unfolds it. */
function roundHead(number: number): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^Ronda ${number}:`) });
}

/** Unfolds the specific round and opens its picker. */
function openPicker(t: Awaited<ReturnType<typeof renderLobby>>['t'], number: number): void {
  fireEvent.click(roundHead(number));
  fireEvent.click(screen.getByRole('button', { name: t('lobby.rounds.chooseLabel', { number }) }));
}

describe('LobbyScreen', () => {
  describe('compromising dilemmas', () => {
    const anonymousWith = (compromisingDilemmas: boolean) => ({
      ...aRoom().settings,
      variant: 'anonymous' as const,
      compromisingDilemmas,
    });

    it('should warn a player who enters a room with compromising dilemmas, and let them stay', async () => {
      // Arrange
      const { t } = await renderLobby(aRoom({ ...AS_LUIS, settings: anonymousWith(true) }));

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('compromisingNotice.understood') }));

      // Assert
      expect(screen.queryByRole('dialog', { name: t('compromisingNotice.title') })).toBeNull();
      expect(screen.getByText(t('lobby.compromising.name'))).toBeDefined();
    });

    it('should warn the players, not the host, when the host turns them on', async () => {
      // Arrange
      const asLuis = await renderLobby(aRoom({ ...AS_LUIS, settings: anonymousWith(false) }));

      // Act
      act(() => asLuis.deliver(aRoom({ ...AS_LUIS, settings: anonymousWith(true) })));

      // Assert
      expect(
        screen.getByRole('dialog', { name: asLuis.t('compromisingNotice.title') }),
      ).toBeDefined();
    });

    it('should never warn the host', async () => {
      // Act
      const { t } = await renderLobby(aRoom({ settings: anonymousWith(true) }));

      // Assert
      expect(screen.queryByRole('dialog', { name: t('compromisingNotice.title') })).toBeNull();
    });

    it('should take who leaves from the warning out of the room', async () => {
      // Arrange
      const { t, send } = await renderLobby(aRoom({ ...AS_LUIS, settings: anonymousWith(true) }));

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('compromisingNotice.leave') }));

      // Assert
      expect(send).toHaveBeenCalledWith({ type: 'leave-room' });
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  describe('what everyone sees', () => {
    it('should show once a player who leaves and comes back before their row has gone', async () => {
      // Arrange
      const room = aRoom();
      const { t, deliver } = await renderLobby(room);
      act(() =>
        deliver(aRoom({ roomVersion: room.roomVersion + 1, players: room.players.slice(0, 2) })),
      );

      // Act
      act(() => deliver(aRoom({ roomVersion: room.roomVersion + 2 })));
      const avatarAnimationEnds = document.querySelector('[data-player-id="test-marta-id"] img');
      if (avatarAnimationEnds) fireEvent.animationEnd(avatarAnimationEnds);

      // Assert
      const list = screen.getByRole('region', { name: t('lobby.players', { count: 3 }) });
      expect(
        within(list)
          .getAllByRole('listitem')
          .map((row) => row.textContent),
      ).toEqual([t('lobby.you'), 'Luis', 'Marta']);
      expect(document.querySelector('[data-leaving]')).toBeNull();
    });

    it('should keep a player who leaves on screen while they go, hidden from assistive technology', async () => {
      // Arrange
      const room = aRoom();
      const { t, deliver } = await renderLobby(room);
      const list = () => screen.getByRole('region', { name: t('lobby.players', { count: 2 }) });

      // Act
      act(() =>
        deliver(aRoom({ roomVersion: room.roomVersion + 1, players: room.players.slice(0, 2) })),
      );
      const leaving = document.querySelector<HTMLElement>('[data-leaving]');
      const named = within(list())
        .getAllByRole('listitem')
        .map((row) => row.textContent);
      const inside = leaving?.querySelector('img');
      if (inside) fireEvent.animationEnd(inside);
      const stillGoing = document.querySelector('[data-leaving]') !== null;
      if (leaving) fireEvent.animationEnd(leaving);

      // Assert
      expect(leaving?.textContent).toBe('Marta');
      expect(stillGoing).toBe(true);
      expect(named).toEqual([t('lobby.you'), 'Luis']);
      expect(document.querySelector('[data-leaving]')).toBeNull();
    });

    it('should let any player mute the game from the menu of the lobby, and remember it on the device', async () => {
      // Arrange
      const { t } = await renderLobby();
      fireEvent.click(screen.getByRole('button', { name: t('gameMenu.open') }));
      const sound = screen.getByRole<HTMLInputElement>('switch', { name: t('sound.label') });
      const before = sound.checked;

      // Act
      fireEvent.click(sound);

      // Assert
      expect(before).toBe(true);
      expect(sound.checked).toBe(false);
      expect(soundPreference().isMuted()).toBe(true);
    });

    it('should let any player leave the room from the menu of the lobby', async () => {
      // Arrange
      const { t, send } = await renderLobby();
      fireEvent.click(screen.getByRole('button', { name: t('gameMenu.open') }));

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('lobby.leave') }));

      // Assert
      expect(send).toHaveBeenCalledWith({ type: 'leave-room' });
    });

    it('should ask who touches the logo before taking them out of the room', async () => {
      // Arrange
      const { t, send, location } = await renderLobby();

      // Act
      fireEvent.click(screen.getByRole('button', { name: 'TheLever.app' }));

      // Assert
      const dialog = screen.getByRole('dialog', { name: t('lobby.toHome.title') });
      expect(within(dialog).getByText(t('lobby.toHome.text'))).toBeDefined();
      expect(send).not.toHaveBeenCalledWith({ type: 'leave-room' });
      expect(location()).toBe('/rooms/test-room-id');
    });

    it('should take who confirms it out of the room and to the start', async () => {
      // Arrange
      const { t, send, location } = await renderLobby();
      fireEvent.click(screen.getByRole('button', { name: 'TheLever.app' }));
      const dialog = screen.getByRole('dialog', { name: t('lobby.toHome.title') });

      // Act
      fireEvent.click(within(dialog).getByRole('button', { name: t('lobby.leave') }));

      // Assert
      expect(send).toHaveBeenCalledWith({ type: 'leave-room' });
      expect(location()).toBe('/app');
    });

    it('should keep in the room who touched the logo and stays', async () => {
      // Arrange
      const { t, send, location } = await renderLobby();
      fireEvent.click(screen.getByRole('button', { name: 'TheLever.app' }));

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('lobby.toHome.stay') }));

      // Assert
      expect(screen.queryByRole('dialog', { name: t('lobby.toHome.title') })).toBeNull();
      expect(send).not.toHaveBeenCalledWith({ type: 'leave-room' });
      expect(location()).toBe('/rooms/test-room-id');
    });

    it('should show the name of TheLever, the code to invite with and who is in the room, nobody marked as the host', async () => {
      // Act
      const { t } = await renderLobby();

      // Assert
      expect(screen.getByText('TheLever.app')).toBeDefined();
      expect(screen.getByLabelText('K 7 M 2 Q')).toBeDefined();
      const players = screen.getByRole('region', { name: t('lobby.players', { count: 3 }) });
      const rows = within(players).getAllByRole('listitem');
      expect(rows.map((row) => row.textContent)).toEqual([t('lobby.you'), 'Luis', 'Marta']);
    });

    it('should sum up the time per dilemma and the kind of room, leaving the rounds to their section', async () => {
      // Act
      const { t } = await renderLobby(
        aRoom({ settings: { ...aRoom().settings, variant: 'anonymous' } }),
      );

      // Assert
      expect(screen.getByText(t('variant.anonymous.name'))).toBeDefined();
      expect(screen.queryByTestId('room-dilemmas')).toBeNull();
      expect(screen.getByTestId('room-settings').textContent).toBe('120 s por dilema');
    });

    it('should fold each round into its line, in the order they play, with the help of the room', async () => {
      // Act
      const { t } = await renderLobby();

      // Assert
      expect(summaries(t, 8)).toEqual(Array.from({ length: 8 }, () => 'De todas las categorías'));
      expect(screen.getByText(t('lobby.rounds.helpNominal'))).toBeDefined();
    });

    it('should tell an anonymous room that nobody will know who put each dilemma', async () => {
      // Act
      const { t } = await renderLobby(
        aRoom({ settings: { ...aRoom().settings, variant: 'anonymous' } }),
      );

      // Assert
      expect(screen.getByText(t('lobby.rounds.helpAnonymous'))).toBeDefined();
    });

    it('should show the dilemma only to who put it, that another player put one, and an empty round', async () => {
      // Arrange
      const rounds: LobbyRoundDto[] = [
        MIXED_ROUNDS[0]!,
        { roundId: 2, origin: 'specific', putBy: 'another', dilemma: null, hasGap: false },
        MIXED_ROUNDS[2]!,
      ];

      // Act
      const { t } = await renderLobby(aRoom({ ...AS_LUIS, rounds }));

      // Assert
      expect(summaries(t, 3)).toEqual([
        '«La palanca»',
        t('lobby.rounds.summary.another'),
        t('lobby.rounds.summary.empty'),
      ]);
    });

    it('should let any player change where the dilemma of a round comes from, keeping the rest', async () => {
      // Arrange
      const { t, send } = await renderLobby(aRoom({ ...AS_LUIS, rounds: MIXED_ROUNDS }));
      fireEvent.click(roundHead(2));

      // Act
      const origins = screen.getByRole('radiogroup', {
        name: t('settings.rounds.origin', { number: 2 }),
      });
      fireEvent.click(within(origins).getByRole('radio', { name: /Nuevo/ }));

      // Assert
      expect(send).toHaveBeenCalledWith({
        type: 'change-rounds',
        rounds: [
          { id: 1, origin: 'specific' },
          { id: 2, origin: 'new' },
          { id: 3, origin: 'new' },
        ],
      });
    });

    it('should set the categories and the age of a random round, where the room allows it', async () => {
      // Arrange
      const { t, send } = await renderLobby(
        aRoom({ ...AS_LUIS, settings: { ...aRoom().settings, adultsOnly: true } }),
      );
      fireEvent.click(roundHead(1));

      // Act
      const age = screen.getByRole('radiogroup', { name: t('settings.content.age.label') });
      fireEvent.click(
        within(age).getByRole('radio', { name: t('settings.content.age.adults-only') }),
      );

      // Assert
      expect(
        screen.queryByRole('radiogroup', { name: t('settings.content.compromising.label') }),
      ).toBeNull();
      const [sent] = send.mock.calls.at(-1)!;
      expect(sent).toEqual({
        type: 'change-rounds',
        rounds: [
          {
            id: 1,
            origin: 'random',
            categories: null,
            content: { age: 'adults-only', compromising: 'any' },
          },
          ...DEFAULT_ROUNDS.slice(1).map(({ roundId }) => ({
            id: roundId,
            origin: 'random',
            categories: null,
            content: { age: 'any', compromising: 'any' },
          })),
        ],
      });
    });

    it('should take a round out, and add one at the end that unfolds once the room has it', async () => {
      // Arrange
      const room = aRoom({ ...AS_LUIS, rounds: MIXED_ROUNDS });
      const { t, send, deliver } = await renderLobby(room);
      fireEvent.click(roundHead(2));

      // Act
      fireEvent.click(
        screen.getByRole('button', { name: t('settings.rounds.remove', { number: 2 }) }),
      );
      fireEvent.click(screen.getByRole('button', { name: t('settings.rounds.add') }));
      act(() =>
        deliver(
          aRoom({
            ...AS_LUIS,
            roomVersion: room.roomVersion + 1,
            rounds: [...MIXED_ROUNDS, { ...DEFAULT_ROUNDS[0]!, roundId: 4 }],
          }),
        ),
      );

      // Assert
      expect(send).toHaveBeenCalledWith({
        type: 'change-rounds',
        rounds: [
          { id: 1, origin: 'specific' },
          { id: 3, origin: 'new' },
        ],
      });
      expect(send).toHaveBeenCalledWith({
        type: 'change-rounds',
        rounds: [
          { id: 1, origin: 'specific' },
          {
            id: 2,
            origin: 'random',
            categories: null,
            content: { age: 'any', compromising: 'any' },
          },
          { id: 3, origin: 'new' },
          { origin: 'random', categories: null, content: { age: 'any', compromising: 'any' } },
        ],
      });
      expect(roundHead(4).getAttribute('aria-expanded')).toBe('true');
    });

    it('should let only the host empty a round another player put, which nobody else can change', async () => {
      // Arrange
      const rounds: LobbyRoundDto[] = [
        { roundId: 1, origin: 'new', putBy: 'another', dilemma: null, hasGap: false },
      ];
      const asLuis = await renderLobby(aRoom({ ...AS_LUIS, rounds }));
      fireEvent.click(roundHead(1));
      const guestCanEmpty = screen.queryByRole('button', {
        name: asLuis.t('lobby.rounds.clearLabel', { number: 1 }),
      });
      const guestSees = screen.getByRole('status').textContent;
      const guestOrigins = screen.queryByRole('radiogroup');
      cleanup();
      const asAna = await renderLobby(aRoom({ rounds }));
      fireEvent.click(roundHead(1));

      // Act
      fireEvent.click(
        screen.getByRole('button', { name: asAna.t('lobby.rounds.clearLabel', { number: 1 }) }),
      );

      // Assert
      expect(guestCanEmpty).toBeNull();
      expect(guestOrigins).toBeNull();
      expect(guestSees).toBe(asLuis.t('lobby.rounds.putByAnother'));
      expect(asAna.send).toHaveBeenCalledWith({ type: 'clear-round-dilemma', roundId: 1 });
    });

    it('should say who put a dilemma that only they see, with the way to change it or edit it', async () => {
      // Arrange
      const rounds: LobbyRoundDto[] = [
        MIXED_ROUNDS[0]!,
        {
          roundId: 2,
          origin: 'new',
          putBy: 'you',
          dilemma: { dilemmaId: 'test-mine', text: 'TestMine', hasGap: false },
          hasGap: false,
        },
      ];
      const { t } = await renderLobby(aRoom({ ...AS_LUIS, rounds }));

      // Act
      fireEvent.click(roundHead(1));
      const specific = document.body.textContent;
      fireEvent.click(roundHead(2));

      // Assert
      expect(specific).toContain(t('lobby.rounds.chosenByYouOnly'));
      expect(
        screen.getByRole('button', { name: t('lobby.rounds.editLabel', { number: 2 }) }),
      ).toBeDefined();
      expect(screen.getByText(t('lobby.rounds.yourNewDilemma'))).toBeDefined();
    });

    it('should send a player without an account to sign in, back to the form of the round', async () => {
      // Arrange
      const { t, location, locationState } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: MIXED_ROUNDS }),
      );
      fireEvent.click(roundHead(3));

      // Act
      fireEvent.click(screen.getByRole('button', { name: new RegExp(t('account.signIn')) }));

      // Assert
      expect(location()).toBe('/sign-in');
      expect(locationState()).toEqual({ returnTo: '/rooms/test-room-id?create=3' });
    });

    it('should open the form of the round on coming back from signing in', async () => {
      // Act
      const { t, location } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: MIXED_ROUNDS }),
        fakeRoomApi(),
        { account: SIGNED_IN, at: '/rooms/test-room-id?create=3' },
      );

      // Assert
      expect(
        await screen.findByRole('heading', { name: t('myDilemmas.editor.newTitle') }),
      ).toBeDefined();
      expect(screen.getByText(t('myDilemmas.editor.round', { number: 3 }))).toBeDefined();
      await waitFor(() => expect(location()).toBe('/rooms/test-room-id'));
    });

    it('should leave the round with its way to sign in on coming back without an account', async () => {
      // Act
      const { t, location } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: MIXED_ROUNDS }),
        fakeRoomApi(),
        { at: '/rooms/test-room-id?create=3' },
      );

      // Assert
      await waitFor(() => expect(location()).toBe('/rooms/test-room-id'));
      expect(screen.getByRole('button', { name: new RegExp(t('account.signIn')) })).toBeDefined();
      expect(screen.queryByRole('heading', { name: t('myDilemmas.editor.newTitle') })).toBeNull();
    });

    it('should not open the form of a round another player filled while the account was read', async () => {
      // Arrange
      let signIn: (email: string) => void = () => undefined;
      const email = new Promise<string>((resolve) => {
        signIn = resolve;
      });
      const session = fakeSession({ email: () => email });
      const room = aRoom({ ...AS_LUIS, rounds: MIXED_ROUNDS });
      const { t, deliver } = await renderLobby(room, fakeRoomApi(), {
        account: { session },
        at: '/rooms/test-room-id?create=3',
      });
      act(() =>
        deliver(
          aRoom({
            ...AS_LUIS,
            roomVersion: room.roomVersion + 1,
            rounds: [
              ...MIXED_ROUNDS.slice(0, 2),
              { roundId: 3, origin: 'new', putBy: 'another', dilemma: null, hasGap: false },
            ],
          }),
        ),
      );

      // Act
      signIn('luis@example.com');
      await waitFor(() => expect(session.finishSigningIn).toHaveBeenCalled());

      // Assert
      expect(screen.queryByRole('heading', { name: t('myDilemmas.editor.newTitle') })).toBeNull();
    });

    it('should open the form of the round in a sheet over the lobby, closed by its X', async () => {
      // Arrange
      const { t } = await renderLobby(aRoom({ ...AS_LUIS, rounds: MIXED_ROUNDS }), fakeRoomApi(), {
        account: SIGNED_IN,
      });
      fireEvent.click(roundHead(3));
      fireEvent.click(
        await screen.findByRole('button', { name: t('lobby.rounds.createLabel', { number: 3 }) }),
      );
      const sheet = screen.getByRole('dialog', { name: t('myDilemmas.editor.newTitle') });

      // Act
      fireEvent.click(within(sheet).getByRole('button', { name: t('myDilemmas.editor.close') }));

      // Assert
      expect(within(sheet).queryByRole('button', { name: t('myDilemmas.back') })).toBeNull();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByTestId('room-code')).toBeDefined();
    });

    it('should ask before the sheet of the form loses what the player wrote, also on Escape', async () => {
      // Arrange
      const { t } = await renderLobby(aRoom({ ...AS_LUIS, rounds: MIXED_ROUNDS }), fakeRoomApi(), {
        account: SIGNED_IN,
      });
      fireEvent.click(roundHead(3));
      fireEvent.click(
        await screen.findByRole('button', { name: t('lobby.rounds.createLabel', { number: 3 }) }),
      );
      const question = screen.getByLabelText(t('myDilemmas.editor.question'));
      fireEvent.change(question, { target: { value: '¿Devuelves la cartera?' } });

      // Act
      fireEvent.keyDown(question, { key: 'Escape' });

      // Assert
      expect(
        await screen.findByRole('button', { name: t('myDilemmas.editor.discardConfirm') }),
      ).toBeDefined();
      expect(
        screen.getByLabelText<HTMLTextAreaElement>(t('myDilemmas.editor.question')).value,
      ).toBe('¿Devuelves la cartera?');
    });

    it('should create the dilemma of a new round and put it in, once the filter approves it', async () => {
      // Arrange
      const previewMyDilemma = vi.fn(async () => APPROVED);
      const createMyDilemma = vi.fn(async () => ({
        result: 'saved' as const,
        dilemmaId: 'test-created',
        changed: true,
        status: 'approved' as const,
        changesInReview: false,
      }));
      const { t, send } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: MIXED_ROUNDS }),
        fakeRoomApi({ previewMyDilemma, createMyDilemma }),
        { account: SIGNED_IN },
      );
      fireEvent.click(roundHead(3));
      fireEvent.click(
        await screen.findByRole('button', { name: t('lobby.rounds.createLabel', { number: 3 }) }),
      );

      // Act
      fireEvent.change(screen.getByLabelText(t('myDilemmas.editor.question')), {
        target: { value: '¿Devuelves la cartera?' },
      });
      fireEvent.change(screen.getByRole('textbox', { name: 'Opción 1' }), {
        target: { value: 'Sí' },
      });
      fireEvent.change(screen.getByRole('textbox', { name: 'Opción 2' }), {
        target: { value: 'No' },
      });
      fireEvent.click(screen.getByRole('button', { name: t('myDilemmas.editor.preview') }));
      fireEvent.click(
        await screen.findByRole('button', { name: t('myDilemmas.preview.put', { number: 3 }) }),
      );

      // Assert
      await waitFor(() =>
        expect(send).toHaveBeenCalledWith({
          type: 'choose-round-dilemma',
          roundId: 3,
          dilemmaId: 'test-created',
        }),
      );
      expect(createMyDilemma).toHaveBeenCalledWith({
        text: '¿Devuelves la cartera?',
        options: [{ text: 'Sí' }, { text: 'No' }],
        language: 'es',
      });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('should tell the player on a round that another player has just put its dilemma', async () => {
      // Arrange
      const room = aRoom({ ...AS_LUIS, rounds: MIXED_ROUNDS });
      const { t, deliver } = await renderLobby(room);
      fireEvent.click(roundHead(3));

      // Act
      act(() =>
        deliver(
          aRoom({
            ...AS_LUIS,
            roomVersion: room.roomVersion + 1,
            rounds: [
              ...MIXED_ROUNDS.slice(0, 2),
              { roundId: 3, origin: 'new', putBy: 'another', dilemma: null, hasGap: false },
            ],
          }),
        ),
      );

      // Assert
      expect(screen.getByRole('status').textContent).toBe(t('lobby.rounds.justTaken'));
    });

    it.each([
      ['anonymous', 3, 4],
      ['nominal', 2, 3],
    ] as const)(
      'should warn a %s room of %i that a dilemma about someone in the group needs %i players',
      async (variant, players, minimum) => {
        // Arrange
        const room = aRoom();
        const rounds: LobbyRoundDto[] = [
          { roundId: 1, origin: 'new', putBy: 'another', dilemma: null, hasGap: true },
        ];

        // Act
        const { t } = await renderLobby(
          aRoom({
            rounds,
            settings: { ...room.settings, variant },
            players: room.players.slice(0, players),
            minimumPlayersForTheGap: minimum,
          }),
        );

        // Assert
        const warning = screen.getByRole('status', { name: '' });
        expect(warning.textContent).toContain(t('lobby.gapWarningTitle'));
        expect(warning.textContent).toContain(t('lobby.gapWarning', { minimum }));
      },
    );

    it('should not warn of a dilemma about someone in the group with enough players', async () => {
      // Arrange
      const rounds: LobbyRoundDto[] = [
        {
          roundId: 1,
          origin: 'specific',
          putBy: 'you',
          dilemma: { dilemmaId: 'test-dilemma-9', text: 'Le mientes a {gap}', hasGap: true },
          hasGap: true,
        },
      ];

      // Act
      const { t } = await renderLobby(aRoom({ rounds }));

      // Assert
      expect(screen.queryByText(t('lobby.gapWarningTitle'))).toBeNull();
      expect(summaries(t, 1)[0]).toBe(`«Le mientes a ${t('pickDilemmas.someone')}»`);
    });

    it('should copy the invitation link where the device cannot share it', async () => {
      // Arrange
      const writeText = vi.fn(async () => {});
      vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
      const { t } = await renderLobby();

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('lobby.share') }));

      // Assert
      await screen.findByRole('button', { name: t('lobby.copied') });
      expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/join/K7M2Q`);
    });

    it('should show at full screen a QR that leads to the room', async () => {
      // Arrange
      const { t } = await renderLobby();

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('lobby.showQr') }));

      // Assert
      const qr = screen.getByRole('img', { name: t('qr.label', { code: 'K7M2Q' }) });
      expect(qr.dataset.link).toBe(`${window.location.origin}/join/K7M2Q`);
    });
  });

  describe('the host', () => {
    it('should start the game once the room has the players it needs', async () => {
      // Arrange
      const { t, send } = await renderLobby();

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('lobby.start') }));

      // Assert
      expect(send).toHaveBeenCalledWith({ type: 'start-game' });
    });

    it('should say why the game did not start, until the room changes', async () => {
      // Arrange
      const { t, deliver } = await renderLobby();

      // Act
      act(() => deliver({ type: 'error', command: 'start-game', code: 'dilemmas-missing' }));
      const shown = screen.getByRole('alert').textContent;
      act(() => deliver(aRoom({ roomVersion: 4 })));

      // Assert
      expect(shown).toBe(t('roomErrors.dilemmas-missing'));
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('should say how many players are missing, as the room says it needs', async () => {
      // Act
      const { t } = await renderLobby(aRoom({ minimumPlayers: 5 }));

      // Assert
      const start = screen.getByRole('button', { name: t('lobby.missing', { count: 2 }) });
      expect(start).toHaveProperty('disabled', true);
    });

    it('should expel a player after confirming it, from the menu of their avatar', async () => {
      // Arrange
      const { t, send } = await renderLobby();
      fireEvent.click(
        screen.getByRole('button', { name: t('playerMenu.open', { name: 'Marta' }) }),
      );
      fireEvent.click(screen.getByRole('button', { name: t('playerMenu.expel') }));

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('expel.confirm') }));

      // Assert
      expect(send).toHaveBeenCalledWith({ type: 'expel-player', playerId: 'test-marta-id' });
    });
  });

  describe('choosing the dilemma of a specific round', () => {
    it('should let any player choose it, away from the dilemmas in other rounds they see', async () => {
      // Arrange
      const searchDilemmas = vi.fn(async () => ({
        dilemmas: [...FOUND, { ...FOUND[0]!, dilemmaId: 'test-dilemma-9', text: 'La palanca' }],
      }));
      const { t, send } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: TO_CHOOSE }),
        fakeRoomApi({ searchDilemmas }),
      );

      // Act
      openPicker(t, 3);
      const picker = screen.getByRole('dialog', { name: t('pickDilemmas.title', { number: 3 }) });
      const taken = await within(picker).findByRole('radio', { name: /La palanca/ });
      fireEvent.click(taken);
      const confirm = within(picker).getByRole('button', { name: t('pickDilemmas.none') });
      const disabledWithTaken = (confirm as HTMLButtonElement).disabled;
      fireEvent.click(within(picker).getByRole('radio', { name: /TestText2/ }));
      fireEvent.click(
        within(picker).getByRole('button', { name: t('pickDilemmas.put', { number: 3 }) }),
      );

      // Assert
      expect(taken.getAttribute('aria-disabled')).toBe('true');
      expect(taken.getAttribute('aria-checked')).toBe('false');
      expect(taken.textContent).toContain(t('pickDilemmas.taken', { number: 1 }));
      expect(disabledWithTaken).toBe(true);
      expect(send).toHaveBeenCalledWith({
        type: 'choose-round-dilemma',
        roundId: 3,
        dilemmaId: 'test-dilemma-2',
      });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('should let the host choose it from the lobby too', async () => {
      // Arrange
      const searchDilemmas = vi.fn(async () => ({ dilemmas: [...FOUND] }));
      const { t, send } = await renderLobby(
        aRoom({ rounds: TO_CHOOSE }),
        fakeRoomApi({ searchDilemmas }),
      );
      openPicker(t, 3);

      // Act
      fireEvent.click(await screen.findByRole('radio', { name: /TestText1/ }));
      fireEvent.click(screen.getByRole('button', { name: t('pickDilemmas.put', { number: 3 }) }));

      // Assert
      expect(send).toHaveBeenCalledWith({
        type: 'choose-round-dilemma',
        roundId: 3,
        dilemmaId: 'test-dilemma-1',
      });
    });

    it('should close the picker once someone else fills the round meanwhile', async () => {
      // Arrange
      const searchDilemmas = vi.fn(async () => ({ dilemmas: [...FOUND] }));
      const room = aRoom({ ...AS_LUIS, rounds: TO_CHOOSE });
      const { t, deliver } = await renderLobby(room, fakeRoomApi({ searchDilemmas }));
      openPicker(t, 3);
      await screen.findByRole('radio', { name: /TestText1/ });

      // Act
      act(() =>
        deliver(
          aRoom({
            ...AS_LUIS,
            roomVersion: room.roomVersion + 1,
            rounds: [
              ...MIXED_ROUNDS.slice(0, 2),
              { roundId: 3, origin: 'specific', putBy: 'another', dilemma: null, hasGap: false },
            ],
          }),
        ),
      );

      // Assert
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('should say why the dilemma could not be chosen', async () => {
      // Arrange
      const { t, deliver } = await renderLobby(aRoom({ ...AS_LUIS, rounds: TO_CHOOSE }));

      // Act
      act(() => deliver({ type: 'error', command: 'choose-round-dilemma', code: 'round-taken' }));

      // Assert
      expect(screen.getByRole('alert').textContent).toBe(t('roomErrors.round-taken'));
    });

    it('should say how many options each dilemma has and its category, and go back', async () => {
      // Arrange
      const searchDilemmas = vi.fn(async () => ({ dilemmas: [...FOUND] }));
      const { t, send } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: TO_CHOOSE }),
        fakeRoomApi({ searchDilemmas }),
      );
      openPicker(t, 3);

      // Act
      const first = await screen.findByRole('radio', { name: /TestText1/ });
      const meta = first.textContent;
      fireEvent.click(screen.getByRole('button', { name: t('pickDilemmas.back') }));

      // Assert
      expect(meta).toContain(
        `${t('categories.honesty')} · ${t('pickDilemmas.options', { count: 2 })}`,
      );
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(send).not.toHaveBeenCalled();
    });

    it('should show the gap of a dilemma as someone in the group', async () => {
      // Arrange
      const withGap = { ...FOUND[0]!, text: 'Le mientes a {gap}' };
      const searchDilemmas = vi.fn(async () => ({ dilemmas: [withGap] }));
      const { t } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: TO_CHOOSE }),
        fakeRoomApi({ searchDilemmas }),
      );

      // Act
      openPicker(t, 3);

      // Assert
      const card = await screen.findByRole('radio', { name: /Le mientes a/ });
      expect(card.textContent).toContain(`Le mientes a ${t('pickDilemmas.someone')}`);
      expect(card.textContent).not.toContain('{gap}');
    });

    it('should search by category and by what the player types, once they stop typing', async () => {
      // Arrange: the third search never answers.
      let calls = 0;
      const searchDilemmas = vi.fn(() =>
        calls++ < 2 ? Promise.resolve({ dilemmas: [...FOUND] }) : new Promise<never>(() => {}),
      );
      const { t } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: TO_CHOOSE }),
        fakeRoomApi({ searchDilemmas }),
      );
      openPicker(t, 3);
      await screen.findByRole('radio', { name: /TestText1/ });
      const categories = screen.getByRole('radiogroup', { name: t('pickDilemmas.categories') });
      const search = screen.getByRole('searchbox', { name: t('pickDilemmas.search') });

      // Act
      fireEvent.click(within(categories).getByRole('radio', { name: t('categories.honesty') }));
      await waitFor(() => expect(searchDilemmas).toHaveBeenCalledTimes(2));
      for (const typed of ['f', 'fa', 'fam']) {
        fireEvent.change(search, { target: { value: typed } });
      }
      await waitFor(() => expect(searchDilemmas).toHaveBeenCalledTimes(3));

      // Assert
      expect(searchDilemmas).toHaveBeenNthCalledWith(2, 'test-room-id', { category: 'honesty' });
      expect(searchDilemmas).toHaveBeenLastCalledWith('test-room-id', {
        category: 'honesty',
        q: 'fam',
      });
      expect(screen.getByRole('radio', { name: /TestText1/ })).toBeDefined();
    });

    it('should show the next dilemmas below when the player asks for more, while there are', async () => {
      // Arrange: the first page ends where the second starts.
      const [first, second] = FOUND;
      const searchDilemmas = vi.fn(async (_roomId: string, { after }: { after?: string }) =>
        after === 'TestNext' ? { dilemmas: [second!] } : { dilemmas: [first!], next: 'TestNext' },
      );
      const { t } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: TO_CHOOSE }),
        fakeRoomApi({ searchDilemmas }),
      );
      openPicker(t, 3);
      await screen.findByRole('radio', { name: /TestText1/ });

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('pickDilemmas.more') }));

      // Assert
      expect(await screen.findByRole('radio', { name: /TestText2/ })).toBeDefined();
      expect(screen.getByRole('radio', { name: /TestText1/ })).toBeDefined();
      expect(searchDilemmas).toHaveBeenLastCalledWith('test-room-id', { after: 'TestNext' });
      expect(screen.queryByRole('button', { name: t('pickDilemmas.more') })).toBeNull();
    });

    it('should say it could not show more, and let the player try again', async () => {
      // Arrange: the second page fails once.
      const [first, second] = FOUND;
      let failed = false;
      const searchDilemmas = vi.fn(async (_roomId: string, { after }: { after?: string }) => {
        if (after === undefined) return { dilemmas: [first!], next: 'TestNext' };
        if (!failed) {
          failed = true;
          throw new Error('TestOffline');
        }
        return { dilemmas: [second!] };
      });
      const { t } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: TO_CHOOSE }),
        fakeRoomApi({ searchDilemmas }),
      );
      openPicker(t, 3);
      await screen.findByRole('radio', { name: /TestText1/ });

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('pickDilemmas.more') }));
      expect(await screen.findByRole('alert')).toHaveProperty(
        'textContent',
        t('pickDilemmas.moreFailed'),
      );
      fireEvent.click(screen.getByRole('button', { name: t('pickDilemmas.more') }));

      // Assert
      expect(await screen.findByRole('radio', { name: /TestText2/ })).toBeDefined();
    });
    it('should open on the dilemmas of a player who has some, those in review not to be put', async () => {
      // Arrange
      const searchDilemmas = vi.fn(async () => ({ dilemmas: [FOUND[0]!] }));
      const myDilemmas = vi.fn(async () => ({
        blocked: null,
        dilemmas: [
          {
            dilemmaId: 'test-dilemma-1',
            language: 'es' as const,
            text: 'TestText1',
            status: 'private' as const,
            changesInReview: false,
            category: 'honesty' as const,
            minimumAge: 16 as const,
            compromising: false,
            hasGap: false,
            visibility: 'private' as const,
            tags: [],
            figures: null,
          },
          {
            dilemmaId: 'test-waiting',
            language: 'es' as const,
            text: 'TestWaiting',
            status: 'in-review' as const,
            changesInReview: false,
            category: 'loyalty' as const,
            minimumAge: 16 as const,
            compromising: false,
            hasGap: false,
            visibility: 'private' as const,
            tags: [],
            figures: null,
          },
        ],
      }));
      const { t } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: TO_CHOOSE }),
        fakeRoomApi({ searchDilemmas, myDilemmas }),
        { account: SIGNED_IN },
      );
      await waitFor(() => expect(screen.getByText(t('lobby.rounds.helpNominal'))).toBeDefined());

      // Act
      await waitFor(() => openPicker(t, 3));
      const waiting = await screen.findByRole('radio', { name: /TestWaiting/ });

      // Assert
      expect(
        screen.getByRole('tab', { name: t('pickDilemmas.mine') }).getAttribute('aria-selected'),
      ).toBe('true');
      expect(searchDilemmas).toHaveBeenCalledWith('test-room-id', { mine: true });
      expect(screen.getByText(t('pickDilemmas.mineHint'))).toBeDefined();
      expect(waiting.getAttribute('aria-disabled')).toBe('true');
      expect(waiting.textContent).toContain(t('pickDilemmas.inReview'));
    });

    it('should invite a player without an account to sign in from their dilemmas', async () => {
      // Arrange
      const searchDilemmas = vi.fn(async () => ({ dilemmas: [...FOUND] }));
      const { t, location } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: TO_CHOOSE }),
        fakeRoomApi({ searchDilemmas }),
      );
      openPicker(t, 3);
      await screen.findByRole('radio', { name: /TestText1/ });

      // Act
      fireEvent.click(screen.getByRole('tab', { name: t('pickDilemmas.mine') }));
      const invited = screen.getByText(t('pickDilemmas.signInTitle'));
      fireEvent.click(screen.getByRole('button', { name: t('account.signIn') }));

      // Assert
      expect(invited).toBeDefined();
      expect(location()).toBe('/sign-in');
    });

    it('should make the round a new one to create the first dilemma of a player who has none', async () => {
      // Arrange
      const searchDilemmas = vi.fn(async (_roomId: string, { mine }: { mine?: boolean }) => ({
        dilemmas: mine ? [] : [...FOUND],
      }));
      const { t, send } = await renderLobby(
        aRoom({ ...AS_LUIS, rounds: TO_CHOOSE }),
        fakeRoomApi({ searchDilemmas }),
        { account: SIGNED_IN },
      );
      await waitFor(() => openPicker(t, 3));
      await screen.findByRole('radio', { name: /TestText1/ });

      // Act
      fireEvent.click(screen.getByRole('tab', { name: t('pickDilemmas.mine') }));
      fireEvent.click(await screen.findByRole('button', { name: t('pickDilemmas.create') }));

      // Assert
      expect(send).toHaveBeenCalledWith({
        type: 'change-rounds',
        rounds: [
          { id: 1, origin: 'specific' },
          {
            id: 2,
            origin: 'random',
            categories: null,
            content: { age: 'any', compromising: 'any' },
          },
          { id: 3, origin: 'new' },
        ],
      });
      expect(screen.getByRole('heading', { name: t('myDilemmas.editor.newTitle') })).toBeDefined();
    });
  });

  describe('another player', () => {
    it('should see the configuration without any way to change it, nor to start or expel', async () => {
      // Act
      const { t } = await renderLobby(aRoom(AS_LUIS));

      // Assert
      expect(screen.queryByRole('button', { name: t('lobby.configure') })).toBeNull();
      expect(screen.queryByRole('button', { name: t('lobby.start') })).toBeNull();
      expect(screen.queryByRole('button', { name: /expulsar/ })).toBeNull();
      expect(screen.getByText(t('lobby.guestWait', { host: 'Ana' }))).toBeDefined();
    });

    it('should show on the own row that the nickname and the avatar can be changed, and only there', async () => {
      // Act
      const { t } = await renderLobby(aRoom(AS_LUIS));

      // Assert
      const own = screen.getByRole('button', {
        name: t('lobby.toChangeProfile', { name: 'Luis' }),
      });
      expect(own.querySelector('[data-edit-mark]')).not.toBeNull();
      expect(document.querySelectorAll('[data-edit-mark]')).toHaveLength(1);
    });

    it('should change the nickname and take any avatar, also one that someone else in the room has', async () => {
      // Arrange
      const { t, send } = await renderLobby(aRoom(AS_LUIS));
      fireEvent.click(
        screen.getByRole('button', { name: t('lobby.toChangeProfile', { name: 'Luis' }) }),
      );

      // Act: Ana has the first face and the first hair in turquoise.
      fireEvent.change(screen.getByRole('textbox', { name: t('profile.nickname') }), {
        target: { value: 'Lucho' },
      });
      fireEvent.click(screen.getByRole('button', { name: t('avatarPicker.colors.turquoise') }));
      fireEvent.click(screen.getByRole('button', { name: t('avatarPicker.face', { number: 1 }) }));
      fireEvent.click(screen.getByRole('tab', { name: t('avatarPicker.parts.hair') }));
      fireEvent.click(screen.getByRole('button', { name: t('avatarPicker.hair', { number: 1 }) }));
      fireEvent.click(screen.getByRole('button', { name: t('profile.save') }));

      // Assert
      expect(send).toHaveBeenCalledWith({
        type: 'change-profile',
        nickname: 'Lucho',
        face: 'face-01',
        hair: 'hair-01',
        color: 'turquoise',
      });
    });

    it('should leave out the avatar of someone with the nickname the player writes', async () => {
      // Arrange: in this lobby Ana has the first face and the first hair in turquoise.
      const { t } = await renderLobby(aRoom(AS_LUIS));
      fireEvent.click(
        screen.getByRole('button', { name: t('lobby.toChangeProfile', { name: 'Luis' }) }),
      );

      // Act
      fireEvent.change(screen.getByRole('textbox', { name: t('profile.nickname') }), {
        target: { value: 'ana' },
      });
      fireEvent.click(screen.getByRole('button', { name: t('avatarPicker.colors.turquoise') }));
      fireEvent.click(screen.getByRole('tab', { name: t('avatarPicker.parts.hair') }));
      fireEvent.click(screen.getByRole('button', { name: t('avatarPicker.hair', { number: 1 }) }));
      fireEvent.click(screen.getByRole('tab', { name: t('avatarPicker.parts.face') }));

      // Assert
      const anas = screen.getByRole('button', { name: t('avatarPicker.face', { number: 1 }) });
      expect(anas).toHaveProperty('disabled', true);
    });

    it('should not save a profile without a nickname', async () => {
      // Arrange
      const { t } = await renderLobby(aRoom(AS_LUIS));
      fireEvent.click(
        screen.getByRole('button', { name: t('lobby.toChangeProfile', { name: 'Luis' }) }),
      );

      // Act
      fireEvent.change(screen.getByRole('textbox', { name: t('profile.nickname') }), {
        target: { value: '  ' },
      });

      // Assert
      expect(screen.getByRole('button', { name: t('profile.save') })).toHaveProperty(
        'disabled',
        true,
      );
    });

    it('should say so when someone with the same nickname took that avatar meanwhile', async () => {
      // Arrange
      const { t, deliver } = await renderLobby(aRoom(AS_LUIS));

      // Act
      act(() =>
        deliver({ type: 'error', code: 'nickname-and-avatar-taken', command: 'change-profile' }),
      );

      // Assert
      expect(screen.getByRole('alert').textContent).toBe(t('roomErrors.nickname-and-avatar-taken'));
    });
  });

  describe('the lobby of a rematch', () => {
    it('should tell which random round has no dilemmas left to play, and unfold its categories', async () => {
      // Arrange
      const rounds: LobbyRoundDto[] = [
        {
          roundId: 1,
          origin: 'random',
          categories: null,
          content: { age: 'any', compromising: 'any' },
          withoutNewDilemmas: false,
        },
        {
          roundId: 2,
          origin: 'random',
          categories: ['honesty'],
          content: { age: 'any', compromising: 'any' },
          withoutNewDilemmas: true,
        },
      ];

      const { t } = await renderLobby(aRoom({ ...AS_LUIS, rounds }));

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('lobby.changeCategories') }));

      // Assert
      expect(screen.getByTestId('rounds-without-new-dilemmas').textContent).toContain(
        t('lobby.noNewDilemmasNotice', { round: 2 }),
      );
      expect(screen.getByText(t('lobby.noNewDilemmas'))).toBeDefined();
      expect(
        screen.getByRole('group', { name: t('settings.rounds.categories', { number: 2 }) }),
      ).toBeDefined();
    });
  });
});

describe('reporting a nickname from the lobby', () => {
  it('should let any player report the nickname of another, and tell nobody', async () => {
    // Arrange
    const { t, send } = await renderLobby(aRoom(AS_LUIS));
    fireEvent.click(screen.getByRole('button', { name: t('playerMenu.open', { name: 'Marta' }) }));
    expect(screen.queryByRole('button', { name: t('playerMenu.expel') })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t('playerMenu.report') }));
    fireEvent.click(screen.getByRole('radio', { name: t('report.reasons.offensive') }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('report.send') }));

    // Assert
    expect(send).toHaveBeenLastCalledWith({
      type: 'report-nickname',
      playerId: 'test-marta-id',
      reason: 'offensive',
    });
    expect(screen.getByRole('status').textContent).toContain(t('reportSent.thanks'));
  });

  it('should offer the reasons of a nickname, not those of a dilemma', async () => {
    // Arrange
    const { t } = await renderLobby(aRoom(AS_LUIS));
    fireEvent.click(screen.getByRole('button', { name: t('playerMenu.open', { name: 'Marta' }) }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('playerMenu.report') }));

    // Assert
    expect(screen.getAllByRole('radio').map(({ textContent }) => textContent)).toEqual([
      t('report.reasons.offensive'),
      t('report.reasons.impersonation'),
      t('report.reasons.illegal'),
      t('report.reasons.other'),
    ]);
    expect(screen.getByRole('link', { name: t('report.privacy') })).toBeDefined();
  });

  describe('the minimum of players and the room of someone else', () => {
    it('should show the fewest players of the room next to its ambience', async () => {
      // Act
      const { t } = await renderLobby(
        aRoom({ ...AS_LUIS, settings: { ...aRoom().settings, variant: 'anonymous' } }),
      );

      // Assert
      const ambience = screen.getByTestId('room-ambience');
      expect(within(ambience).getByTestId('minimum-players').textContent).toBe(
        t('badges.players', { minimum: 3 }),
      );
      expect(within(ambience).queryByTestId('anonymous-badge')).toBeNull();
    });

    it('should offer the host alone to join another room, until someone comes in', async () => {
      // Arrange
      const alone = aRoom({ players: aRoom().players.slice(0, 1) });
      const { t, deliver } = await renderLobby(alone);
      const offer = () => screen.queryByRole('region', { name: t('lobby.joinOther.title') });
      const whileAlone = offer();

      // Act
      act(() => deliver(aRoom({ roomVersion: 4, players: aRoom().players.slice(0, 2) })));

      // Assert
      expect(whileAlone).not.toBeNull();
      expect(offer()).toBeNull();
    });

    it('should not offer another room to a player who is not the host', async () => {
      // Act
      const { t } = await renderLobby(aRoom({ ...AS_LUIS }));

      // Assert
      expect(screen.queryByRole('region', { name: t('lobby.joinOther.title') })).toBeNull();
    });
  });
});
