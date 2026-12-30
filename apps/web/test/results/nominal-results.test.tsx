import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { GameStateDto } from '@thelever-app/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { playedDilemmas } from '../../src/game/played-dilemmas.ts';
import { keepInstallPrompt } from '../../src/install/install-prompt.ts';
import { ResultsPhase } from '../../src/phases/results-phase.tsx';
import { describeCard, groupCardOf, personalCardOf } from '../../src/results/card-content.ts';
import { RESULTS_INTRO_MS } from '../../src/results/results-intro.tsx';
import { fakeConnection } from '../support/fake-connection.ts';
import { goInTheStrip } from '../support/results-strip.ts';
import { aGame } from '../support/game.ts';
import { aHistoryEntry } from '../support/history.ts';
import { providersFor, renderWithProviders } from '../support/render.tsx';
import { ResearchConsentProvider } from '../../src/research/research-consent-context.tsx';
import { fakeRoomApi, FIRST_ACCESS_DONE } from '../support/routing.tsx';

/** Ana uses the screen in a nominal room with Luis and Marta. */
const PLAYERS: GameStateDto['players'] = ['Ana', 'Luis', 'Marta'].map((nickname) => ({
  playerId: `test-${nickname.toLowerCase()}-id`,
  nickname,
  avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
  answered: false,
  connected: true,
  left: false,
}));

const RESULTS: NonNullable<GameStateDto['results']> = {
  titles: [
    {
      title: 'almas-gemelas',
      winners: [{ playerIds: ['test-ana-id', 'test-marta-id'], count: 4, of: 6 }],
      runnersUp: [],
    },
    {
      title: 'verso-suelto',
      winners: [{ playerIds: ['test-marta-id'], count: 2, of: 3 }],
      runnersUp: [{ playerIds: ['test-ana-id'], count: 1, of: 3 }],
    },
    {
      title: 'el-mentalista',
      winners: [
        { playerIds: ['test-ana-id'], count: 120, of: null },
        { playerIds: ['test-luis-id'], count: 120, of: null },
      ],
      runnersUp: [],
    },
  ],
  knownBestBy: { playerIds: ['test-luis-id', 'test-marta-id'], points: 66 },
  mostDivisiveDilemma: null,
  mostUnanimousDilemma: null,
};

const RANKING: NonNullable<GameStateDto['ranking']> = [
  { playerId: 'test-ana-id', points: 120, position: 1, mentalist: true },
  { playerId: 'test-luis-id', points: 120, position: 1, mentalist: true },
  { playerId: 'test-marta-id', points: 55, position: 3, mentalist: false },
];

function atStep(step: number | null, overrides: Partial<GameStateDto> = {}): GameStateDto {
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
    stage:
      step === null
        ? { kind: 'ended', movedOnBy: 'test-luis-id', step: null }
        : { kind: 'results', movedOnBy: 'test-luis-id', step },
    ranking: RANKING,
    results: RESULTS,
    ...overrides,
  });
}

async function renderPhase(game: GameStateDto) {
  const fake = fakeConnection();
  const { t } = await renderWithProviders(<ResultsPhase onShowQr={() => {}} />, {
    connection: fake.connection,
  });
  act(() => fake.deliver(game));
  return { ...fake, t };
}

/** Renders the phase with the clock faked once the translations are loaded, from its first screen. */
async function renderFromTheStart(game: GameStateDto) {
  const fake = fakeConnection();
  const { Providers, t } = await providersFor({ connection: fake.connection });
  vi.useFakeTimers();
  render(<ResultsPhase onShowQr={() => {}} />, { wrapper: Providers });
  act(() => fake.deliver(game));
  return { ...fake, t };
}

/** Renders the phase on its first step, once the passage to the results is over. */
async function renderPastTheIntro(game: GameStateDto) {
  const rendered = await renderFromTheStart(game);
  act(() => vi.advanceTimersByTime(RESULTS_INTRO_MS));
  return rendered;
}

describe('ResultsPhase, in a nominal room', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('should first mark the passage from the rounds to the results, for a moment', async () => {
    // Act
    const { t } = await renderFromTheStart(atStep(0));
    const intro = screen.queryByRole('heading', { name: t('results.introTitle') });
    const body = screen.queryByText(t('results.introNominal'));
    act(() => vi.advanceTimersByTime(RESULTS_INTRO_MS));

    // Assert
    expect(intro).not.toBeNull();
    expect(body).not.toBeNull();
    expect(screen.queryByRole('heading', { name: t('results.introTitle') })).toBeNull();
    expect(screen.getByRole('heading', { name: t('results.titles.almas-gemelas') })).toBeDefined();
  });

  it('should offer no way back from the first screen of the results', async () => {
    // Act
    const { t } = await renderFromTheStart(atStep(0));
    act(() => vi.advanceTimersByTime(RESULTS_INTRO_MS));

    // Assert
    expect(screen.queryByRole('button', { name: t('results.back') })).toBeNull();
  });

  it('should not mark the passage again on a later screen', async () => {
    // Act
    const { t } = await renderFromTheStart(atStep(1));

    // Assert
    expect(screen.queryByRole('heading', { name: t('results.introTitle') })).toBeNull();
  });

  it('should let the player go through the screens before the ranking on their own, without moving anyone', async () => {
    // Arrange
    const { connection, t } = await renderPastTheIntro(atStep(0));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('results.next') }));
    fireEvent.click(screen.getByRole('button', { name: t('results.next') }));
    const third = screen.queryByRole('heading', { name: t('results.titles.el-mentalista') });
    fireEvent.click(screen.getByRole('button', { name: t('results.back') }));

    // Assert
    expect(third).not.toBeNull();
    expect(screen.getByRole('heading', { name: t('results.titles.verso-suelto') })).toBeDefined();
    expect(screen.getByText(t('results.label', { step: 2, total: 5 }))).toBeDefined();
    expect(connection.send).not.toHaveBeenCalled();
  });

  it('should be ready for the ranking on reaching it, and wait there for who is missing', async () => {
    // Arrange
    const { connection, deliver, t } = await renderPastTheIntro(atStep(0));

    // Act
    goInTheStrip(t, t('results.strip.rankingWaits'));
    act(() => deliver(atStep(0, { readyToMoveOn: ['test-ana-id'] })));

    // Assert
    expect(connection.send).toHaveBeenCalledWith({ type: 'ready-to-move-on', fromPosition: 3 });
    expect(screen.getByRole('heading', { name: t('results.wait.title') })).toBeDefined();
    const missing = screen.getByRole('list', { name: t('results.wait.missing') });
    expect(
      within(missing)
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual(['Luis', 'Marta']);
  });

  it('should let the player go back to any title while the ranking waits', async () => {
    // Arrange
    const { t } = await renderPastTheIntro(atStep(0));
    goInTheStrip(t, t('results.strip.rankingWaits'));

    // Act
    goInTheStrip(t, t('results.titles.verso-suelto'));

    // Assert
    expect(screen.getByRole('heading', { name: t('results.titles.verso-suelto') })).toBeDefined();
  });

  it('should show everyone the ranking once it opens, wherever each one is', async () => {
    // Arrange
    const { deliver, t } = await renderPastTheIntro(atStep(0));

    // Act
    act(() => deliver(atStep(1)));

    // Assert
    expect(screen.getByRole('heading', { name: t('ranking.nominalTitle') })).toBeDefined();
  });

  it('should go straight from the ranking to any title and back, without telling anyone', async () => {
    // Arrange
    const { connection, t } = await renderPhase(atStep(1));

    // Act
    goInTheStrip(t, t('results.titles.verso-suelto'));
    const title = screen.queryByRole('heading', { name: t('results.titles.verso-suelto') });
    goInTheStrip(t, t('results.strip.ranking'));

    // Assert
    expect(title).not.toBeNull();
    expect(screen.getByRole('heading', { name: t('ranking.nominalTitle') })).toBeDefined();
    expect(connection.send).not.toHaveBeenCalled();
  });

  it('should let the player look back from the ranking', async () => {
    // Arrange
    const { t } = await renderPhase(atStep(1));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('results.back') }));

    // Assert
    expect(screen.getByRole('heading', { name: t('results.knowsTitle') })).toBeDefined();
  });

  it('should show each title on a screen of its own, with its winners, their fact and the runner-up', async () => {
    // Arrange
    const { t } = await renderPastTheIntro(atStep(0));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('results.next') }));

    // Assert
    expect(screen.getByRole('heading', { name: t('results.titles.verso-suelto') })).toBeDefined();
    expect(screen.getByTestId('title-winner').textContent).toContain('Marta');
    expect(screen.getByTestId('title-winner').textContent).toContain(
      t('results.facts.verso-suelto', { count: 2, of: 3 }),
    );
    expect(screen.getByTestId('title-runner-up').textContent).toContain('Ana');
    expect(screen.getByText(t('results.label', { step: 2, total: 5 }))).toBeDefined();
  });

  it('should share a title among every winner on a tie, and show both members of a pair', async () => {
    // Arrange
    const { t } = await renderPastTheIntro(atStep(0));

    // Act
    goInTheStrip(t, t('results.titles.el-mentalista'));

    // Assert
    expect(screen.getAllByTestId('title-winner').map(({ textContent }) => textContent)).toEqual([
      expect.stringContaining('Ana'),
      expect.stringContaining('Luis'),
    ]);
  });

  it('should let who only watches the results, out of the game, go through them without moving anyone on', async () => {
    // Arrange
    const { connection, t } = await renderPastTheIntro(atStep(0, { inGame: false }));

    // Act
    goInTheStrip(t, t('results.strip.rankingWaits'));

    // Assert
    expect(connection.send).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: t('results.wait.title') })).toBeDefined();
    expect(screen.queryByRole('button', { name: t('ranking.next') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('moveOn.waiting') })).toBeNull();
  });

  it('should tell the player alone who knows them best, after the titles', async () => {
    // Arrange
    const { t } = await renderPastTheIntro(atStep(0));

    // Act
    goInTheStrip(t, t('results.strip.knows'));

    // Assert
    expect(screen.getByRole('heading', { name: t('results.knowsTitle') })).toBeDefined();
    expect(screen.getByTestId('known-best-names').textContent).toBe('Luis y Marta');
    expect(screen.getByText(t('results.onlyYou'))).toBeDefined();
  });

  it('should end with the ranking, with the badges of the titles each one won', async () => {
    // Act
    const { t } = await renderPhase(atStep(1));

    // Assert
    const rows = within(screen.getByRole('list', { name: t('ranking.nominalTitle') })).getAllByRole(
      'listitem',
    );
    expect(
      within(rows[0]!)
        .getAllByRole('img')
        .map((badge) => badge.getAttribute('aria-label')),
    ).toEqual([t('results.titles.almas-gemelas'), t('results.titles.el-mentalista')]);
    expect(within(rows[2]!).getAllByRole('img')).toHaveLength(2);
  });
});

describe('RoomEndScreen', () => {
  it('should take the player back from the end to the ranking and any title, and back to the end', async () => {
    // Arrange
    const { connection, t } = await renderPhase(atStep(null));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('gameMenu.open') }));
    fireEvent.click(screen.getByRole('button', { name: t('end.review') }));
    const ranking = screen.queryByRole('heading', { name: t('ranking.nominalTitle') });
    goInTheStrip(t, t('results.titles.verso-suelto'));
    const title = screen.queryByRole('heading', { name: t('results.titles.verso-suelto') });
    goInTheStrip(t, t('results.strip.ranking'));
    fireEvent.click(screen.getByRole('button', { name: t('results.toTheEnd') }));

    // Assert
    expect(ranking).not.toBeNull();
    expect(title).not.toBeNull();
    expect(screen.getByRole('heading', { name: t('end.position', { position: 1 }) })).toBeDefined();
    expect(connection.send).not.toHaveBeenCalled();
  });

  it('should not invite to play live at the end of a room, which is played live', async () => {
    // Arrange
    const { t } = await renderPhase(atStep(null));

    // Act
    const notice = screen.queryByRole('heading', { name: t('sentGame.end.live.title') });

    // Assert
    expect(notice).toBeNull();
  });

  it('should let any player start the rematch, not only the host', async () => {
    // Arrange
    const { connection, t } = await renderPhase(atStep(null, { hostId: 'test-luis-id' }));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('end.rematch') }));

    // Assert
    expect(connection.send).toHaveBeenCalledWith({ type: 'start-rematch' });
  });

  it('should take the player out of the room and back to the start from the footer', async () => {
    // Arrange
    const { connection, t } = await renderPhase(atStep(null));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('end.home') }));

    // Assert
    expect(connection.send).toHaveBeenCalledWith({ type: 'leave-room' });
  });

  it('should offer to install the app where the browser offers it, and count the offer and the install', async () => {
    // Arrange
    keepInstallPrompt(window);
    const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn(() => Promise.resolve()),
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    });
    act(() => {
      window.dispatchEvent(offer);
    });
    const installOffered = vi.fn(async () => undefined);
    const installAccepted = vi.fn(async () => undefined);
    const fake = fakeConnection();
    const { t } = await renderWithProviders(<ResultsPhase onShowQr={() => {}} />, {
      connection: fake.connection,
      api: fakeRoomApi({ installOffered, installAccepted }),
    });
    act(() => fake.deliver(atStep(null)));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('installOffer.install') }));

    // Assert
    expect(offer.prompt).toHaveBeenCalled();
    expect(installOffered).toHaveBeenCalledExactlyOnceWith('game-end');
    await waitFor(() => expect(installAccepted).toHaveBeenCalledExactlyOnceWith('game-end'));
  });

  it('should show one notice at most: the way to sign in, once the offer to install is closed', async () => {
    // Arrange
    keepInstallPrompt(window);
    act(() => {
      window.dispatchEvent(
        Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
          prompt: vi.fn(() => Promise.resolve()),
          userChoice: Promise.resolve({ outcome: 'dismissed' as const }),
        }),
      );
    });
    const fake = fakeConnection();
    const { t } = await renderWithProviders(<ResultsPhase onShowQr={() => {}} />, {
      connection: fake.connection,
      api: fakeRoomApi({ installOffered: vi.fn(async () => undefined) }),
    });
    act(() => fake.deliver(atStep(null, { history: aHistoryEntry() })));
    const signIn = () => screen.queryByRole('link', { name: t('account.signIn') });
    const before = signIn();

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('installOffer.close') }));

    // Assert
    expect(before).toBeNull();
    expect(signIn()).not.toBeNull();
  });

  it('should remind once of the research question, in the place of the other notices, and open it over the end', async () => {
    // Arrange
    const research = { ...FIRST_ACCESS_DONE.research!, answered: false, reminderDue: true };
    const shown = { ...FIRST_ACCESS_DONE, research: { ...research, reminderDue: false } };
    const researchReminderShown = vi.fn(async () => shown);
    const answerResearchQuestion = vi.fn(async () => FIRST_ACCESS_DONE);
    const onChanged = vi.fn();
    const fake = fakeConnection();
    const { t } = await renderWithProviders(
      <ResearchConsentProvider research={research} onChanged={onChanged}>
        <ResultsPhase onShowQr={() => {}} />
      </ResearchConsentProvider>,
      {
        connection: fake.connection,
        api: fakeRoomApi({ researchReminderShown, answerResearchQuestion }),
      },
    );
    act(() => fake.deliver(atStep(null, { history: aHistoryEntry() })));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('research.title') }));
    const question = await screen.findByRole('dialog', { name: t('research.title') });
    fireEvent.click(
      within(question).getByRole('checkbox', { name: t('research.research.statement') }),
    );
    fireEvent.click(within(question).getByRole('button', { name: t('firstAccess.continue') }));

    // Assert: told once that it showed, answered from the reminder, and gone with the answer.
    expect(screen.queryByRole('link', { name: t('account.signIn') })).toBeNull();
    expect(researchReminderShown).toHaveBeenCalledOnce();
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith(shown));
    await waitFor(() =>
      expect(answerResearchQuestion).toHaveBeenCalledWith(
        expect.objectContaining({ research: true, commercialLicence: false, moment: 'reminder' }),
      ),
    );
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: t('research.title') })).toBeNull(),
    );
    expect(screen.getByRole('heading', { name: t('end.position', { position: 1 }) })).toBeDefined();
  });

  it('should take the reminder closed as the research question answered with nothing given', async () => {
    // Arrange
    const research = { ...FIRST_ACCESS_DONE.research!, answered: false, reminderDue: true };
    const answerResearchQuestion = vi.fn(async () => FIRST_ACCESS_DONE);
    const fake = fakeConnection();
    const { t } = await renderWithProviders(
      <ResearchConsentProvider research={research} onChanged={vi.fn()}>
        <ResultsPhase onShowQr={() => {}} />
      </ResearchConsentProvider>,
      {
        connection: fake.connection,
        api: fakeRoomApi({
          researchReminderShown: vi.fn(async () => FIRST_ACCESS_DONE),
          answerResearchQuestion,
        }),
      },
    );
    act(() => fake.deliver(atStep(null, { history: aHistoryEntry() })));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('account.dismiss') }));

    // Assert
    expect(screen.queryByRole('button', { name: t('research.title') })).toBeNull();
    expect(answerResearchQuestion).toHaveBeenCalledExactlyOnceWith({
      research: false,
      commercialLicence: false,
      shownAsGiven: [],
      shown: { research: 1, 'commercial-licence': 1 },
      moment: 'reminder',
      language: 'es',
      globalPrivacyControl: false,
    });
  });

  it.each([
    ['who was already reminded of the research consent', FIRST_ACCESS_DONE.research],
    [
      'who has given the research consent',
      { ...FIRST_ACCESS_DONE.research!, given: ['research' as const], reminderDue: true },
    ],
    ['who is under 18', null],
  ])('should not remind %s of it', async (_who, research) => {
    // Arrange
    const fake = fakeConnection();
    const { t } = await renderWithProviders(
      <ResearchConsentProvider research={research} onChanged={vi.fn()}>
        <ResultsPhase onShowQr={() => {}} />
      </ResearchConsentProvider>,
      { connection: fake.connection },
    );

    // Act
    act(() => fake.deliver(atStep(null, { history: aHistoryEntry() })));

    // Assert
    expect(screen.queryByRole('button', { name: t('research.title') })).toBeNull();
    expect(screen.getByRole('link', { name: t('account.signIn') })).toBeDefined();
  });

  it('should not remind of it who only watched the end of the game', async () => {
    // Arrange
    const research = { ...FIRST_ACCESS_DONE.research!, answered: false, reminderDue: true };
    const fake = fakeConnection();
    const { t } = await renderWithProviders(
      <ResearchConsentProvider research={research} onChanged={vi.fn()}>
        <ResultsPhase onShowQr={() => {}} />
      </ResearchConsentProvider>,
      { connection: fake.connection },
    );

    // Act
    act(() => fake.deliver(atStep(null, { inGame: false })));

    // Assert
    expect(screen.queryByRole('button', { name: t('research.title') })).toBeNull();
  });

  it('should sum up the results: the ranking with its badges and every title with who won it', async () => {
    // Act
    const { t } = await renderPhase(atStep(null));

    // Assert
    const rows = within(screen.getByRole('list', { name: t('ranking.nominalTitle') })).getAllByRole(
      'listitem',
    );
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Ana'),
      expect.stringContaining('Luis'),
      expect.stringContaining('Marta'),
    ]);
    expect(
      within(rows[0]!)
        .getAllByRole('img')
        .map((badge) => badge.getAttribute('aria-label')),
    ).toEqual([t('results.titles.almas-gemelas'), t('results.titles.el-mentalista')]);
    const titles = within(screen.getByRole('list', { name: t('end.titles') })).getAllByRole(
      'listitem',
    );
    expect(titles.map((title) => title.textContent)).toEqual([
      expect.stringMatching(/Almas gemelas.*Ana \(tú\) y Marta/),
      expect.stringMatching(/Verso suelto.*Marta/),
      expect.stringMatching(/El Mentalista.*Ana \(tú\).*Luis/),
    ]);
  });

  it('should tell apart the pairs that share a title on a tie', async () => {
    // Arrange
    const tied: NonNullable<GameStateDto['results']> = {
      ...RESULTS,
      titles: [
        {
          title: 'almas-gemelas',
          winners: [
            { playerIds: ['test-ana-id', 'test-marta-id'], count: 4, of: 6 },
            { playerIds: ['test-luis-id', 'test-marta-id'], count: 4, of: 6 },
          ],
          runnersUp: [],
        },
      ],
    };

    // Act
    const { t } = await renderPhase(atStep(null, { results: tied }));

    // Assert
    const [title] = within(screen.getByRole('list', { name: t('end.titles') })).getAllByRole(
      'listitem',
    );
    expect(title?.textContent).toContain('Ana (tú) y Marta · Luis y Marta');
  });

  it('should tell the player their place and who knows them best', async () => {
    // Act
    const { t } = await renderPhase(atStep(null));

    // Assert
    expect(screen.getByRole('heading', { name: t('end.position', { position: 1 }) })).toBeDefined();
    expect(screen.getByTestId('end-known-best').textContent).toBe(
      t('end.knownBest', { names: 'Luis y Marta', count: 2 }),
    );
  });

  it('should open the card of the player, with the nicknames of the others hidden until shown', async () => {
    // Arrange
    const { t } = await renderPhase(atStep(null));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('end.shareCard') }));

    // Assert
    const card = await screen.findByTestId('share-card');
    expect(card.getAttribute('aria-label')).not.toContain('Luis');
    fireEvent.click(screen.getByRole('switch'));
    expect(screen.getByTestId('share-card').getAttribute('aria-label')).toContain('Luis');
  });

  it('should keep nothing played for who joined once the game had ended, nor offer a card', async () => {
    // Arrange
    localStorage.clear();

    // Act
    const { t } = await renderPhase(atStep(null, { inGame: false, ranking: RANKING }));

    // Assert
    expect(playedDilemmas()).toEqual([]);
    expect(screen.queryByRole('button', { name: t('end.shareCard') })).toBeNull();
    expect(screen.getByText(t('end.notInGame'))).toBeDefined();
  });
});

describe('the cards', () => {
  const t = ((key: string, options?: Record<string, unknown>) =>
    `${key}${options ? JSON.stringify(options) : ''}`) as unknown as Parameters<
    typeof personalCardOf
  >[1];

  it('should put on the card of the player their place, who knows them best and their titles with the partner', () => {
    // Act
    const shown = personalCardOf(atStep(null), t, true, 'es');
    const hidden = personalCardOf(atStep(null), t, false, 'es');

    // Assert
    expect(shown.headline).toBe('card.place{"position":1,"players":3}');
    expect(shown.sections).toEqual([
      {
        kind: 'people',
        label: 'card.knowsMe',
        someone: 'card.someone',
        people: [
          { avatar: PLAYERS[1]!.avatar, name: 'Luis' },
          { avatar: PLAYERS[2]!.avatar, name: 'Marta' },
        ],
      },
      {
        kind: 'chips',
        label: 'card.myTitles',
        chips: [
          {
            icon: 'favorite',
            text: 'results.titles.almas-gemelas',
            shown: 'card.withPartner{"title":"results.titles.almas-gemelas","name":"Marta"}',
            people: [{ avatar: PLAYERS[2]!.avatar, name: 'Marta' }],
          },
          {
            icon: 'psychology',
            text: 'results.titles.el-mentalista',
            shown: 'results.titles.el-mentalista',
            people: [],
          },
        ],
      },
    ]);
    expect(hidden.sections[1]).toMatchObject({
      chips: [{ shown: 'results.titles.almas-gemelas' }, { shown: 'results.titles.el-mentalista' }],
    });
    expect(describeCard(shown, t)).toContain(
      'card.withPartner{"title":"results.titles.almas-gemelas","name":"Marta"}',
    );
    expect(describeCard(hidden, t)).not.toContain('Marta');
    expect(describeCard(hidden, t)).toContain(
      'card.withPartner{"title":"results.titles.almas-gemelas","name":"card.someone"}',
    );
  });

  it('should put on the card of the group the dilemma that divided it most, with the gap as «alguien del grupo»', () => {
    // Arrange
    const game = atStep(null, {
      dilemmas: [
        {
          dilemmaId: 'test-dilemma-1',
          personInTheGap: 'test-luis-id',
          private: false,
          category: 'life-and-death',
          text: 'Si {gap} miente, ¿qué haces?',
          options: [
            { optionId: 'test-option-a', text: 'Decírselo a {gap}' },
            { optionId: 'test-option-b', text: 'Callar' },
          ],
        },
      ],
      results: {
        titles: [],
        knownBestBy: null,
        mostDivisiveDilemma: {
          dilemmaId: 'test-dilemma-1',
          distribution: [
            { optionId: 'test-option-a', count: 2 },
            { optionId: 'test-option-b', count: 1 },
          ],
        },
        mostUnanimousDilemma: null,
      },
    });

    // Act
    const card = groupCardOf(game, t, 'es');

    // Assert
    expect(card.sections).toEqual([
      {
        kind: 'dilemma',
        label: 'card.mostDivisive',
        text: 'Si pickDilemmas.someone miente, ¿qué haces?',
        bars: [
          {
            text: 'Decírselo a pickDilemmas.someone',
            percent: 67,
            shown: '67\u00a0%',
            color: '--color-option-a',
          },
          { text: 'Callar', percent: 33, shown: '33\u00a0%', color: '--color-option-b' },
        ],
      },
    ]);
  });
});
