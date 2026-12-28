import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { GAP_MARKER, type GameStateDto } from '@thelever-app/protocol';
import { playedDilemmas } from '../../src/game/played-dilemmas.ts';
import type { RoomApi } from '../../src/room/room-api.ts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ResultsPhase } from '../../src/phases/results-phase.tsx';
import { RESULTS_INTRO_MS } from '../../src/results/results-intro.tsx';
import { fakeConnection } from '../support/fake-connection.ts';
import { goInTheStrip } from '../support/results-strip.ts';
import { aGame } from '../support/game.ts';
import { type AccountOptions, fakeSync } from '../support/account.tsx';
import { aHistoryEntry } from '../support/history.ts';
import { providersFor } from '../support/render.tsx';
import { fakeRoomApi } from '../support/routing.tsx';
import { percentOf } from '../../src/i18n/format.ts';
import { useLocation } from 'react-router';

/** A text as Testing Library reads it from the page: every run of white space, a single space. */
const asShown = (text: string) => text.replace(/\s+/g, ' ');

/** Ana uses the screen; Luis and Marta play with her in an anonymous room, and Pablo left. */
const PLAYERS: GameStateDto['players'] = ['Ana', 'Luis', 'Marta', 'Pablo'].map((nickname) => ({
  playerId: `test-${nickname.toLowerCase()}-id`,
  nickname,
  avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
  answered: null,
  connected: true,
  left: nickname === 'Pablo',
}));

/** Luis and Marta tie at the top; Ana comes third. */
const RANKING: NonNullable<GameStateDto['ranking']> = [
  { playerId: 'test-luis-id', points: 250, position: 1, mentalist: true },
  { playerId: 'test-marta-id', points: 250, position: 1, mentalist: true },
  { playerId: 'test-ana-id', points: 180, position: 3, mentalist: false },
];

type Results = NonNullable<GameStateDto['results']>;

/** Whoever leads the ranking with some points is El Mentalista, all of them on a tie. */
function mentalistsOf(ranking: NonNullable<GameStateDto['ranking']>): Results['titles'] {
  const leaders = ranking.filter(({ mentalist }) => mentalist);
  return leaders.length === 0
    ? []
    : [
        {
          title: 'el-mentalista',
          winners: leaders.map(({ playerId, points }) => ({
            playerIds: [playerId],
            count: points,
            of: null,
          })),
          runnersUp: [],
        },
      ];
}

/** Luis predicted best the split of the third dilemma; Marta answered fastest. */
const ANONYMOUS_TITLES: Results['titles'] = [
  {
    title: 'ojo-de-halcon',
    winners: [{ playerIds: ['test-luis-id'], count: 98, of: null, dilemmaId: 'test-dilemma-3' }],
    runnersUp: [{ playerIds: ['test-ana-id'], count: 95, of: null, dilemmaId: 'test-dilemma-1' }],
  },
  {
    title: 'el-rayo',
    winners: [{ playerIds: ['test-marta-id'], count: 14_000, of: null }],
    runnersUp: [{ playerIds: ['test-ana-id'], count: 19_200, of: null }],
  },
];

/** The first dilemma split 2 to 1, the second all on one side. */
const GROUP: Pick<Results, 'mostDivisiveDilemma' | 'mostUnanimousDilemma'> = {
  mostDivisiveDilemma: {
    dilemmaId: 'test-dilemma-1',
    distribution: [
      { optionId: 'test-option-1a', count: 2 },
      { optionId: 'test-option-1b', count: 1 },
    ],
  },
  mostUnanimousDilemma: {
    dilemmaId: 'test-dilemma-2',
    distribution: [
      { optionId: 'test-option-2a', count: 3 },
      { optionId: 'test-option-2b', count: 0 },
    ],
  },
};

function atStage(
  kind: 'results' | 'ended',
  ranking = RANKING,
  {
    titles = [],
    group = {},
    step = 0,
  }: {
    titles?: Results['titles'];
    group?: Partial<typeof GROUP>;
    step?: number;
  } = {},
): GameStateDto {
  const game = aGame();
  return aGame({
    players: PLAYERS,
    round: {
      ...game.round,
      position: 2,
      phase: 'reveal',
      revealedBy: 'early',
      revealedEarlyBy: 'test-luis-id',
    },
    stage: { kind, movedOnBy: 'test-luis-id', step: kind === 'results' ? step : null },
    ranking,
    results: {
      titles: [...titles, ...mentalistsOf(ranking)],
      knownBestBy: null,
      mostDivisiveDilemma: group.mostDivisiveDilemma ?? null,
      mostUnanimousDilemma: group.mostUnanimousDilemma ?? null,
    },
  });
}

/** Where the app is, as the router says it, with what the history keeps with it. */
function LocationProbe() {
  const { pathname, state } = useLocation();
  return (
    <output data-testid="location" data-state={JSON.stringify(state)}>
      {pathname}
    </output>
  );
}

/** Renders the phase with the clock faked once the translations are loaded, and lets the passage go. */
async function renderPhase(
  game: GameStateDto,
  {
    pastTheIntro = true,
    account = {},
    api = fakeRoomApi(),
  }: { pastTheIntro?: boolean; account?: AccountOptions; api?: RoomApi } = {},
) {
  const fake = fakeConnection();
  const { Providers, t } = await providersFor({ connection: fake.connection, account, api });
  vi.useFakeTimers();
  render(
    <>
      <ResultsPhase onShowQr={() => {}} />
      <LocationProbe />
    </>,
    { wrapper: Providers },
  );
  act(() => fake.deliver(game));
  if (pastTheIntro) act(() => vi.advanceTimersByTime(RESULTS_INTRO_MS));
  return { ...fake, t };
}

describe('ResultsPhase', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('should first mark the passage from the rounds to the ranking, for a moment', async () => {
    // Act
    const { t } = await renderPhase(atStage('results'), { pastTheIntro: false });

    // Assert
    expect(screen.getByRole('heading', { name: t('results.introTitle') })).toBeDefined();
    expect(screen.getByText(t('ranking.title'))).toBeDefined();
    expect(screen.queryByRole('button', { name: t('ranking.next') })).toBeNull();
  });

  it('should offer no way back from the only screen of the results of an anonymous room', async () => {
    // Act
    const { t } = await renderPhase(atStage('results'));

    // Assert
    expect(screen.queryByRole('button', { name: t('results.back') })).toBeNull();
  });

  describe('the ranking of who reads the group best', () => {
    it('should rank everyone still in the game by their points, sharing a position on a tie', async () => {
      // Act
      const { t } = await renderPhase(atStage('results'));

      // Assert
      expect(screen.getByRole('heading', { name: t('ranking.title') })).toBeDefined();
      const rows = within(screen.getByRole('list', { name: t('ranking.title') })).getAllByRole(
        'listitem',
      );
      expect(rows.map((row) => row.textContent)).toEqual([
        expect.stringContaining('Luis'),
        expect.stringContaining('Marta'),
        expect.stringContaining('Ana'),
      ]);
      expect(rows[0]?.textContent).toContain(t('ranking.position', { position: 1 }));
      expect(rows[1]?.textContent).toContain(t('ranking.position', { position: 1 }));
      expect(rows[2]?.textContent).toContain(t('ranking.position', { position: 3 }));
      expect(rows[2]?.textContent).toContain(t('ranking.points', { count: 180 }));
    });

    it('should mark El Mentalista, all of them on a tie', async () => {
      // Act
      const { t } = await renderPhase(atStage('results'));

      // Assert
      expect(screen.getAllByRole('img', { name: t('ranking.mentalist') })).toHaveLength(2);
    });

    it('should show next to each player the badges of the titles they won', async () => {
      // Act
      const { t } = await renderPhase(
        atStage('results', RANKING, { titles: ANONYMOUS_TITLES, step: 2 }),
      );

      // Assert
      const rows = within(screen.getByRole('list', { name: t('ranking.title') })).getAllByRole(
        'listitem',
      );
      const luis = rows.find((row) => row.textContent?.includes('Luis'))!;
      const marta = rows.find((row) => row.textContent?.includes('Marta'))!;
      expect(within(luis).getByRole('img', { name: 'Ojo de halcón' })).toBeDefined();
      expect(within(luis).getByRole('img', { name: t('ranking.mentalist') })).toBeDefined();
      expect(within(marta).getByRole('img', { name: 'El Rayo' })).toBeDefined();
    });

    it('should say the player is ready to move on from the ranking to the end of the game', async () => {
      // Arrange
      const { connection, t } = await renderPhase(atStage('results'));

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('ranking.next') }));

      // Assert
      expect(connection.send).toHaveBeenCalledWith({ type: 'ready-to-move-on', fromPosition: 3 });
    });
  });

  describe('the titles and the screens of the group', () => {
    it('should show Ojo de halcón first, with the points, the dilemma and the runner-up', async () => {
      // Act
      const { t } = await renderPhase(
        atStage('results', RANKING, { titles: ANONYMOUS_TITLES, group: GROUP }),
      );

      // Assert
      expect(screen.getByText(t('results.label', { step: 1, total: 5 }))).toBeDefined();
      expect(screen.getByRole('heading', { name: 'Ojo de halcón' })).toBeDefined();
      expect(
        screen.getByText(t('results.facts.ojo-de-halcon', { count: 98, position: 3 })),
      ).toBeDefined();
      expect(screen.getByTestId('title-runner-up').textContent).toContain(
        t('results.facts.ojo-de-halcon', { count: 95, position: 1 }),
      );
    });

    it('should show El Rayo with the seconds on average', async () => {
      // Arrange
      const { t } = await renderPhase(
        atStage('results', RANKING, { titles: ANONYMOUS_TITLES, group: GROUP }),
      );

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('results.next') }));

      // Assert
      expect(screen.getByRole('heading', { name: 'El Rayo' })).toBeDefined();
      expect(screen.getByText(t('results.facts.el-rayo', { count: 14 }))).toBeDefined();
      expect(screen.getByTestId('title-runner-up').textContent).toContain(
        t('results.facts.el-rayo', { count: 19.2 }),
      );
    });

    it('should show the dilemma that divided the group the most, with its split and nobody named', async () => {
      // Arrange
      const { t } = await renderPhase(
        atStage('results', RANKING, { titles: ANONYMOUS_TITLES, group: GROUP }),
      );

      // Act
      goInTheStrip(t, t('results.strip.divided'));

      // Assert
      expect(screen.getByRole('heading', { name: t('results.group.divided') })).toBeDefined();
      expect(screen.getByText('Texto del dilema 1')).toBeDefined();
      expect(
        screen.getByText(
          asShown(t('reveal.optionCount', { count: 2, percent: percentOf(67, 'es') })),
        ),
      ).toBeDefined();
      expect(screen.getByText(t('results.group.dividedNote'))).toBeDefined();
      expect(screen.queryByTestId('title-winner')).toBeNull();
    });

    it('should take the player from the dilemma that united the group the most to wait for the ranking', async () => {
      // Arrange
      const { connection, t } = await renderPhase(
        atStage('results', RANKING, { titles: ANONYMOUS_TITLES, group: GROUP }),
      );
      goInTheStrip(t, t('results.strip.united'));
      expect(screen.getByRole('heading', { name: t('results.group.united') })).toBeDefined();

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('results.toRanking') }));

      // Assert
      expect(connection.send).toHaveBeenCalledWith({ type: 'ready-to-move-on', fromPosition: 3 });
      expect(screen.getByRole('heading', { name: t('results.wait.title') })).toBeDefined();
    });

    it('should let the player look back at the screen before, on their own', async () => {
      // Arrange
      const { connection, t } = await renderPhase(
        atStage('results', RANKING, { titles: ANONYMOUS_TITLES, group: GROUP }),
      );
      goInTheStrip(t, t('results.strip.divided'));

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('results.back') }));

      // Assert
      expect(screen.getByRole('heading', { name: 'El Rayo' })).toBeDefined();
      expect(connection.send).not.toHaveBeenCalled();
    });

    it('should skip the screen of the group that has no dilemma', async () => {
      // Act
      const { t } = await renderPhase(
        atStage('results', RANKING, {
          titles: ANONYMOUS_TITLES,
          group: { mostDivisiveDilemma: GROUP.mostDivisiveDilemma },
        }),
      );

      // Assert
      const strip = within(screen.getByRole('navigation', { name: t('results.strip.label') }));
      expect(strip.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([
        'Ojo de halcón',
        'El Rayo',
        t('results.strip.divided'),
        t('results.strip.ranking'),
      ]);
    });
  });

  describe('the end of the game', () => {
    it('should offer to send to another group no dilemma about someone of the group, which a small group would not play', async () => {
      // Arrange
      const ended = atStage('ended');
      const game = {
        ...ended,
        dilemmas: ended.dilemmas.map((dilemma, index) =>
          index === 1 ? { ...dilemma, text: `¿Qué haría ${GAP_MARKER}?` } : dilemma,
        ),
      };
      const { t } = await renderPhase(game);

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('gameMenu.open') }));
      fireEvent.click(screen.getByRole('button', { name: t('end.sendDilemma.button') }));

      // Assert
      const sheet = screen.getByRole('dialog', { name: t('end.sendDilemma.title') });
      expect(
        within(sheet)
          .getAllByRole('button')
          .map((button) => button.textContent),
      ).toEqual(['1Texto del dilema 1', '2Texto del dilema 3']);
    });

    it('should offer to send to another group no private dilemma, which only plays in a room', async () => {
      // Arrange
      const ended = atStage('ended');
      const game = {
        ...ended,
        dilemmas: ended.dilemmas.map((dilemma, index) =>
          index === 0 ? { ...dilemma, private: true } : dilemma,
        ),
      };
      const { t } = await renderPhase(game);

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('gameMenu.open') }));
      fireEvent.click(screen.getByRole('button', { name: t('end.sendDilemma.button') }));

      // Assert
      const sheet = screen.getByRole('dialog', { name: t('end.sendDilemma.title') });
      expect(
        within(sheet)
          .getAllByRole('button')
          .map((button) => button.textContent),
      ).toEqual(['1Texto del dilema 2', '2Texto del dilema 3']);
    });

    it('should let the player leave the room to send a dilemma they played to another group, in the ambience of the room', async () => {
      // Arrange
      const { connection, t } = await renderPhase({ ...atStage('ended'), ambience: 'spicy' });
      fireEvent.click(screen.getByRole('button', { name: t('gameMenu.open') }));
      fireEvent.click(screen.getByRole('button', { name: t('end.sendDilemma.button') }));
      const sheet = screen.getByRole('dialog', { name: t('end.sendDilemma.title') });
      const offered = within(sheet)
        .getAllByRole('button')
        .map((button) => button.textContent);

      // Act
      fireEvent.click(within(sheet).getByRole('button', { name: /Texto del dilema 2/ }));

      // Assert
      expect(offered).toEqual([
        '1Texto del dilema 1',
        '2Texto del dilema 2',
        '3Texto del dilema 3',
      ]);
      const location = screen.getByTestId('location');
      expect(location.textContent).toBe('/send');
      expect(JSON.parse(location.dataset['state'] ?? 'null')).toEqual({
        ambience: 'spicy',
        dilemma: { dilemmaId: 'test-dilemma-2', text: 'Texto del dilema 2', from: 'room' },
      });
      expect(connection.send).toHaveBeenCalledWith({ type: 'leave-room' });
    });

    it('should keep the game in the history once, and offer to sign in to keep it', async () => {
      // Arrange
      const sync = fakeSync();
      const entry = aHistoryEntry({ gameId: aGame().gameId });

      // Act
      const { t, deliver } = await renderPhase(
        { ...atStage('ended'), history: entry },
        { account: { sync } },
      );
      act(() => deliver({ ...atStage('ended'), history: entry }));

      // Assert
      expect(sync.keep).toHaveBeenCalledOnce();
      expect(sync.keep).toHaveBeenCalledWith(entry, { signedIn: false });
      const notice = screen.getByRole('note');
      expect(within(notice).getByRole('link', { name: t('account.signIn') })).toBeDefined();
    });

    it('should not offer to sign in for a game without history', async () => {
      // Act
      await renderPhase(atStage('ended'));

      // Assert
      expect(screen.queryByRole('note')).toBeNull();
    });

    it('should tell the player their place reading the group', async () => {
      // Act
      const { t } = await renderPhase(atStage('ended'));

      // Assert
      expect(
        screen.getByRole('heading', { name: t('end.position', { position: 3 }) }),
      ).toBeDefined();
    });

    it('should show the ranking of who reads the group best', async () => {
      // Act
      const { t } = await renderPhase(atStage('ended'));

      // Assert
      const rows = within(screen.getByRole('list', { name: t('ranking.title') })).getAllByRole(
        'listitem',
      );
      expect(rows.map((row) => row.textContent)).toEqual([
        expect.stringContaining('Luis'),
        expect.stringContaining('Marta'),
        expect.stringContaining('Ana'),
      ]);
    });

    it('should list every title of the anonymous room with who won it', async () => {
      // Act
      const { t } = await renderPhase(atStage('ended', RANKING, { titles: ANONYMOUS_TITLES }));

      // Assert
      const titles = within(screen.getByRole('list', { name: t('end.titles') })).getAllByRole(
        'listitem',
      );
      expect(titles.map((row) => row.textContent)).toEqual([
        expect.stringContaining('Ojo de halcón'),
        expect.stringContaining('El Rayo'),
        expect.stringContaining('El Mentalista'),
      ]);
      expect(titles[0]?.textContent).toContain('Luis');
      expect(titles[1]?.textContent).toContain('Marta');
    });

    it('should keep on the device the dilemmas the player played', async () => {
      // Arrange
      localStorage.clear();

      // Act
      await renderPhase(atStage('ended'));

      // Assert
      expect(playedDilemmas()).toEqual(atStage('ended').dilemmas.map(({ dilemmaId }) => dilemmaId));
    });

    describe('sharing TheLever with another group', () => {
      const HOSTED_BY_LUIS = { ...atStage('ended'), hostId: 'test-luis-id' };

      afterEach(() => {
        vi.unstubAllGlobals();
      });

      /** The room server, which only takes note of what the device tells it of the share. */
      const counting = () => {
        const theLeverShared = vi.fn<RoomApi['theLeverShared']>(async () => undefined);
        return { theLeverShared, api: fakeRoomApi({ theLeverShared }) };
      };

      it('should share a message about TheLever, with a link that says it came from the end of a game', async () => {
        // Arrange
        const share = vi.fn(() => Promise.resolve());
        vi.stubGlobal('navigator', { ...navigator, share });
        const { connection, t } = await renderPhase(HOSTED_BY_LUIS, counting());

        // Act
        fireEvent.click(screen.getByRole('button', { name: t('end.shareTheLever.button') }));

        // Assert
        expect(share).toHaveBeenCalledWith({
          title: 'TheLever',
          text: t('end.shareTheLever.message'),
          url: `${window.location.origin}/app?ref=room-end`,
        });
        expect(connection.send).not.toHaveBeenCalled();
      });

      it('should copy the message with its link where the device has no share sheet, and say so', async () => {
        // Arrange
        const writeText = vi.fn(() => Promise.resolve());
        vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
        const { t } = await renderPhase(HOSTED_BY_LUIS, counting());

        // Act
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: t('end.shareTheLever.button') }));
        });

        // Assert
        expect(writeText).toHaveBeenCalledWith(
          `${t('end.shareTheLever.message')}\n${window.location.origin}/app?ref=room-end`,
        );
        expect(screen.getByRole('button', { name: t('gameMenu.copied') })).not.toBeNull();
        const announced = screen.getAllByRole('status').map(({ textContent }) => textContent);
        expect(announced).toContain(t('gameMenu.copied'));
      });

      it.each([
        ['shared', 'the player sends it with the share sheet', () => Promise.resolve(), undefined],
        [
          'dismissed',
          'the player closes the share sheet',
          () => Promise.reject(new DOMException('closed', 'AbortError')),
          undefined,
        ],
        ['copied', 'the device has no share sheet', undefined, () => Promise.resolve()],
        [
          'refused',
          'the browser refuses to copy',
          undefined,
          () => Promise.reject(new DOMException('refused', 'NotAllowedError')),
        ],
      ] as const)(
        'should tell the room server that it ended %s when %s',
        async (outcome, _when, share, writeText) => {
          // Arrange
          vi.stubGlobal('navigator', { ...navigator, share, clipboard: { writeText } });
          const { theLeverShared, api } = counting();
          const { t } = await renderPhase(HOSTED_BY_LUIS, { api });

          // Act
          await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: t('end.shareTheLever.button') }));
          });

          // Assert
          expect(theLeverShared).toHaveBeenCalledExactlyOnceWith({ moment: 'game-end', outcome });
        },
      );

      it('should share it once when the player taps again before the share sheet closes', async () => {
        // Arrange
        let close = () => {};
        const share = vi.fn(() => new Promise<void>((resolve) => (close = resolve)));
        vi.stubGlobal('navigator', { ...navigator, share });
        const { theLeverShared, api } = counting();
        const { t } = await renderPhase(HOSTED_BY_LUIS, { api });
        const button = screen.getByRole('button', { name: t('end.shareTheLever.button') });

        // Act
        fireEvent.click(button);
        fireEvent.click(button);
        await act(async () => close());
        await act(async () => {
          fireEvent.click(button);
        });
        await act(async () => close());

        // Assert
        expect(share).toHaveBeenCalledTimes(2);
        expect(theLeverShared).toHaveBeenCalledTimes(2);
      });

      it('should share it all the same when the room server does not take note of it', async () => {
        // Arrange
        const writeText = vi.fn(() => Promise.resolve());
        vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
        const theLeverShared = vi.fn(() => Promise.reject(new Error('the room server is down')));
        const { t } = await renderPhase(HOSTED_BY_LUIS, { api: fakeRoomApi({ theLeverShared }) });

        // Act
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: t('end.shareTheLever.button') }));
        });

        // Assert
        expect(theLeverShared).toHaveBeenCalled();
        expect(screen.getByRole('button', { name: t('gameMenu.copied') })).not.toBeNull();
      });

      it('should not offer it to the host', async () => {
        // Act
        const { t } = await renderPhase(atStage('ended'));

        // Assert
        expect(screen.queryByRole('button', { name: t('end.shareTheLever.button') })).toBeNull();
      });

      it('should not offer it to who came once the game had ended, who has not played', async () => {
        // Act
        const { t } = await renderPhase({ ...HOSTED_BY_LUIS, inGame: false });

        // Assert
        expect(screen.queryByRole('button', { name: t('end.shareTheLever.button') })).toBeNull();
      });

      it('should keep the offer when the host leaves and the player takes the role, also back from the titles', async () => {
        // Arrange
        const { deliver, t } = await renderPhase(HOSTED_BY_LUIS);

        // Act
        act(() => deliver({ ...HOSTED_BY_LUIS, hostId: 'test-ana-id' }));
        const offered = screen.queryByRole('button', { name: t('end.shareTheLever.button') });
        fireEvent.click(screen.getByRole('button', { name: t('gameMenu.open') }));
        fireEvent.click(screen.getByRole('button', { name: t('end.review') }));
        fireEvent.click(screen.getByRole('button', { name: t('results.toTheEnd') }));

        // Assert
        expect(offered).not.toBeNull();
        expect(
          screen.queryByRole('button', { name: t('end.shareTheLever.button') }),
        ).not.toBeNull();
      });
    });

    it('should let the player leave the room from the menu of the game', async () => {
      // Arrange
      const { connection, t } = await renderPhase(atStage('ended'));
      fireEvent.click(screen.getByRole('button', { name: t('gameMenu.open') }));

      // Act
      fireEvent.click(screen.getByRole('button', { name: t('gameMenu.leave') }));

      // Assert
      expect(connection.send).toHaveBeenCalledWith({ type: 'leave-room' });
    });
  });
});
