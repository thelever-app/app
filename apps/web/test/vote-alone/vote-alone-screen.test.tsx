import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { DilemmaPreviewResponseDto, WorldResultResponseDto } from '@thelever-app/protocol';
import { GAP_MARKER } from '@thelever-app/protocol';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RoomApiError } from '../../src/room/room-api.ts';
import { VoteAloneScreen } from '../../src/vote-alone/vote-alone-screen.tsx';
import { type WorldVotes, worldVotes } from '../../src/vote-alone/world-votes.ts';
import { fakeRoomApi, renderAtRoute } from '../support/routing.tsx';
import { phoneThatSharesCards } from '../support/shared-card.ts';

vi.mock('../../src/results/draw-card.ts', async (original) => ({
  ...(await original<typeof import('../../src/results/draw-card.ts')>()),
  drawCard: vi.fn(() => Promise.resolve()),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const PREVIEW: DilemmaPreviewResponseDto = {
  dilemmaId: 'dlm-7',
  name: 'La palanca',
  category: 'life-and-death',
  optionCount: 2,
  minimumAge: 16,
  compromising: false,
  language: 'es',
  text: `¿Bajas la palanca aunque arrolle a ${GAP_MARKER}?`,
  options: [
    { optionId: 'TestOptionA', text: 'La bajo' },
    { optionId: 'TestOptionB', text: `Salvo a ${GAP_MARKER}` },
  ],
  version: 2,
};

const FEW: WorldResultResponseDto = { shown: false, answers: 12, needed: 20 };

const SHOWN: WorldResultResponseDto = {
  shown: true,
  answers: 1206,
  options: [
    { optionId: 'TestOptionA', percentage: 81 },
    { optionId: 'TestOptionB', percentage: 19 },
  ],
  yours: { percentage: 81, points: 89 },
};

/** The votes of a device that keeps them only in memory. */
function deviceVotes(): WorldVotes {
  const items = new Map<string, string>();
  return worldVotes(() => ({
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
  }));
}

async function renderVote({
  preview = PREVIEW,
  result = FEW,
  worldResult = async () => result,
  voteAlone = vi.fn(async () => undefined),
  votes = deviceVotes(),
  at = '/vote/TestPublicId?lang=es&back=%2Fes%2Fvida-y-muerte%2Fla-palanca-7',
}: {
  preview?: DilemmaPreviewResponseDto;
  result?: WorldResultResponseDto;
  worldResult?: () => Promise<WorldResultResponseDto>;
  voteAlone?: (publicId: string, optionId: string) => Promise<void>;
  votes?: WorldVotes;
  at?: string;
} = {}) {
  const api = fakeRoomApi({
    previewDilemma: vi.fn(async () => preview),
    voteAlone: vi.fn(voteAlone),
    worldResult: vi.fn(worldResult),
  });
  const rendered = await renderAtRoute(<VoteAloneScreen votes={votes} />, {
    api,
    at,
    path: '/vote/:publicId',
  });
  return { ...rendered, api, votes };
}

/** Votes the first option with the prediction the screen starts with, with the button that says `see`. */
/** The visitor votes the first option, goes on to predict the world, maybe moves it, and sees the result. */
async function voteTheFirstOption(see: string, firstShare?: number) {
  fireEvent.click(await screen.findByRole('radio', { name: 'La bajo' }));
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  if (firstShare !== undefined) {
    fireEvent.change(screen.getByRole('slider'), { target: { value: String(firstShare) } });
  }
  fireEvent.click(screen.getByRole('button', { name: see }));
}

const SEVENTY = [
  { optionId: 'TestOptionA', share: 70 },
  { optionId: 'TestOptionB', share: 30 },
];

describe('VoteAloneScreen', () => {
  it('should show the dilemma to vote alone, with the gap in words, its options and the prediction', async () => {
    // Act
    const { t } = await renderVote();

    // Assert
    expect((await screen.findByTestId('vote-alone-name')).textContent).toBe('La palanca');
    expect(screen.getAllByText(new RegExp(t('voteAlone.someoneInYourGroup'))).length).toBe(2);
    expect(screen.getByRole('radio', { name: 'La bajo' })).toBeDefined();
    expect(screen.getByRole('button', { name: t('dilemma.choose') }).hasAttribute('disabled')).toBe(
      true,
    );
    fireEvent.click(screen.getByRole('radio', { name: 'La bajo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(
      screen.getByRole('heading', { name: '¿Cómo crees que se repartirá el mundo?' }),
    ).toBeDefined();
    expect(screen.getByRole('slider')).toBeDefined();
    expect(t('voteAlone.see')).toBeDefined();
  });

  it('should vote, keep the vote and the prediction on the device and show the world result', async () => {
    // Arrange
    const { t, api, votes } = await renderVote();

    // Act
    await voteTheFirstOption(t('voteAlone.see'), 70);

    // Assert
    expect(await screen.findByText(t('world.fewTitle'))).toBeDefined();
    expect(api.voteAlone).toHaveBeenCalledWith('TestPublicId', 'TestOptionA', false);
    expect(api.worldResult).toHaveBeenCalledWith('TestPublicId', 'TestOptionA', SEVENTY, false);
    expect(votes.voteOf('TestPublicId')).toEqual({
      optionId: 'TestOptionA',
      prediction: SEVENTY,
      version: 2,
    });
  });

  it('should say how many answers there are and how many it needs while there are too few, with no figures', async () => {
    // Act
    const { t } = await renderVote();
    await voteTheFirstOption(t('voteAlone.see'));

    // Assert
    const result = await screen.findByTestId('world-result');
    expect(result.textContent).toContain(t('world.fewBody', { count: 12, needed: 20 }));
    expect(result.textContent).not.toContain('%');
  });

  it('should show how the world voted, which share thought like the visitor and the points of their prediction', async () => {
    // Act
    const { t } = await renderVote({ result: SHOWN });
    await voteTheFirstOption(t('voteAlone.see'));

    // Assert
    const result = await screen.findByTestId('world-result');
    expect(within(result).getByTestId('world-same').textContent?.replace(/\s+/g, ' ')).toBe(
      'El 81 %pensó como tú.',
    );
    expect(within(result).getByTestId('world-prediction-points').dataset.points).toBe('89');
    expect(result.textContent).toContain('89 puntos');
    expect(within(result).getByText(t('world.yours', { option: 'La bajo' }))).toBeDefined();
    expect(result.textContent?.replace(/\s+/g, ' ')).toContain('19 %');
    expect(result.textContent).toContain(`Salvo a ${t('voteAlone.someoneInYourGroup')}`);
    expect(result.textContent).not.toContain(GAP_MARKER);
  });

  it('should offer to share the result once it shows how the world voted, with the card of the dilemma', async () => {
    // Arrange
    const { t } = await renderVote({ result: SHOWN });
    await voteTheFirstOption(t('voteAlone.see'));

    // Act
    fireEvent.click(await screen.findByRole('button', { name: t('daily.share') }));

    // Assert
    const card = (await screen.findByTestId('share-card')).getAttribute('aria-label') ?? '';
    expect(screen.getByRole('dialog').textContent).toContain(t('daily.card.title'));
    expect(card).toContain('La palanca');
    expect(card).toContain(
      `¿Bajas la palanca aunque arrolle a ${t('voteAlone.someoneInYourGroup')}?`,
    );
    expect(card).toMatch(/La bajo, 81\s%/);
    expect(card).not.toContain(t('daily.card.yourVote', { option: 'La bajo' }));
    expect(card).not.toContain(GAP_MARKER);
  });

  it.each([
    ['anyone can vote alone', {}],
    ['for adults', { minimumAge: 18 }],
    ['that is compromising', { compromising: true }],
  ] as const)(
    'should share the card of a dilemma %s with the link of the dilemma',
    async (_which, dilemma) => {
      // Arrange
      const share = phoneThatSharesCards();
      const { t } = await renderVote({ preview: { ...PREVIEW, ...dilemma }, result: SHOWN });
      await voteTheFirstOption(t('voteAlone.see'));
      fireEvent.click(await screen.findByRole('button', { name: t('daily.share') }));

      // Act
      const button = await screen.findByRole('button', { name: t('card.share') });
      await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false));
      fireEvent.click(button);

      // Assert
      await waitFor(() => expect(share).toHaveBeenCalled());
      expect(share.mock.lastCall?.[0].url).toBe(
        `${window.location.origin}/es/d/TestPublicId?utm_source=card&utm_campaign=dilemma`,
      );
    },
  );

  it('should offer to share the dilemma, not its result, while the result has too few answers to show', async () => {
    // Arrange
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share });
    const { t } = await renderVote();
    await voteTheFirstOption(t('voteAlone.see'));
    await screen.findByText(t('world.fewTitle'));

    // Act
    fireEvent.click(screen.getByRole('button', { name: t('shareDilemma.button') }));

    // Assert
    expect(screen.queryByRole('button', { name: t('daily.share') })).toBeNull();
    expect(share).toHaveBeenCalledWith({
      title: 'TheLever',
      text: `¿Bajas la palanca aunque arrolle a ${t('voteAlone.someoneInYourGroup')}?`,
      url: `${window.location.origin}/es/d/TestPublicId?ref=dilemma`,
    });
  });

  it.each([
    ['for adults', { minimumAge: 18 }],
    ['that is compromising', { compromising: true }],
  ] as const)(
    'should offer to share a dilemma %s too while its result has too few answers',
    async (_which, dilemma) => {
      // Act
      const { t } = await renderVote({ preview: { ...PREVIEW, ...dilemma } });
      await voteTheFirstOption(t('voteAlone.see'));

      // Assert
      await screen.findByText(t('world.fewTitle'));
      expect(screen.getByRole('button', { name: t('shareDilemma.button') })).toBeDefined();
    },
  );

  it('should offer to share the dilemma when its result does not come', async () => {
    // Arrange
    const { t } = await renderVote({
      worldResult: async () => {
        throw new RoomApiError(undefined);
      },
    });

    // Act
    await voteTheFirstOption(t('voteAlone.see'));

    // Assert
    expect(await screen.findByText(t('roomErrors.unknown'))).toBeDefined();
    expect(screen.getByRole('button', { name: t('shareDilemma.button') })).toBeDefined();
    expect(screen.queryByRole('button', { name: t('daily.share') })).toBeNull();
  });

  it('should not offer to share anything while the result comes', async () => {
    // Arrange
    const { t } = await renderVote({ worldResult: () => new Promise<never>(() => undefined) });

    // Act
    await voteTheFirstOption(t('voteAlone.see'));

    // Assert
    expect(await screen.findByText(t('voteAlone.loadingResult'))).toBeDefined();
    expect(screen.queryByRole('button', { name: t('shareDilemma.button') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('daily.share') })).toBeNull();
  });

  it('should show the world result straight away to a device that already voted the dilemma', async () => {
    // Arrange
    const votes = deviceVotes();
    votes.save('TestPublicId', { optionId: 'TestOptionB', prediction: SEVENTY, version: 2 });

    // Act
    const { t, api } = await renderVote({ votes });

    // Assert
    expect(await screen.findByText(t('world.fewTitle'))).toBeDefined();
    expect(screen.queryByRole('button', { name: t('voteAlone.see') })).toBeNull();
    expect(api.worldResult).toHaveBeenCalledWith('TestPublicId', 'TestOptionB', SEVENTY, false);
  });

  it('should offer to vote again a dilemma that changed since the device voted it', async () => {
    // Arrange: the device voted the version 1, and the dilemma is now at its version 2.
    const votes = deviceVotes();
    votes.save('TestPublicId', { optionId: 'TestOptionB', prediction: SEVENTY, version: 1 });

    // Act
    const { api } = await renderVote({ votes });

    // Assert
    expect(await screen.findByRole('radio', { name: 'La bajo' })).toBeDefined();
    expect(api.worldResult).not.toHaveBeenCalled();
  });

  it('should announce the world result once the visitor predicted the world', async () => {
    // Act
    const { t } = await renderVote();
    await voteTheFirstOption(t('voteAlone.see'), 70);

    // Assert
    const result = await screen.findByTestId('world-result');
    expect(within(result).getByRole('status').textContent).toContain(t('world.fewTitle'));
  });

  it('should show the world result when the server had already counted a vote of the visitor', async () => {
    // Act
    const { t, votes } = await renderVote({
      voteAlone: async () => {
        throw new RoomApiError('already-voted');
      },
    });
    await voteTheFirstOption(t('voteAlone.see'));

    // Assert
    expect(await screen.findByText(t('world.fewTitle'))).toBeDefined();
    expect(votes.voteOf('TestPublicId')).toEqual({
      optionId: 'TestOptionA',
      prediction: [
        { optionId: 'TestOptionA', share: 50 },
        { optionId: 'TestOptionB', share: 50 },
      ],
      version: 2,
    });
  });

  it('should lead back to the arguments on the public page the link came from', async () => {
    // Act
    const { t } = await renderVote();
    await voteTheFirstOption(t('voteAlone.see'));

    // Assert
    expect(
      (await screen.findByRole('link', { name: t('voteAlone.arguments') })).getAttribute('href'),
    ).toBe('/es/vida-y-muerte/la-palanca-7');
    expect(screen.getByRole('link', { name: t('voteAlone.play') }).getAttribute('href')).toBe(
      '/new/TestPublicId',
    );
  });

  it('should not lead anywhere outside the public web, whatever the link says', async () => {
    // Act
    const { t } = await renderVote({ at: '/vote/TestPublicId?back=https%3A%2F%2Fexample.com' });
    await voteTheFirstOption(t('voteAlone.see'));
    await screen.findByTestId('world-result');

    // Assert
    expect(screen.queryByRole('link', { name: t('voteAlone.arguments') })).toBeNull();
  });

  it('should open the detail of the catalog of a dilemma its link does not let vote alone, as one for adults', async () => {
    // Arrange
    const api = fakeRoomApi({
      previewDilemma: vi.fn(async () => {
        throw new RoomApiError('dilemma-not-found');
      }),
    });

    // Act
    const { location, navigationType } = await renderAtRoute(
      <VoteAloneScreen votes={deviceVotes()} />,
      { api, at: '/vote/TestPublicId?lang=es&ref=dilemma', path: '/vote/:publicId' },
    );

    // Assert
    await waitFor(() => expect(location()).toBe('/catalog/TestPublicId'));
    expect(navigationType()).toBe('REPLACE');
  });

  it('should say the dilemma is not available when the catalog leads to none it can vote alone', async () => {
    // Arrange
    const api = fakeRoomApi({
      previewDilemma: vi.fn(async () => {
        throw new RoomApiError('dilemma-not-found');
      }),
    });

    // Act
    const { t } = await renderAtRoute(<VoteAloneScreen votes={deviceVotes()} />, {
      api,
      at: '/vote/TestPublicId?from=catalog',
      path: '/vote/:publicId',
    });

    // Assert
    const alert = await screen.findByRole('alert');
    expect(
      within(alert).getByRole('heading', { name: t('voteAlone.unavailable.title') }),
    ).toBeDefined();
    expect(alert.textContent).toContain(t('voteAlone.unavailable.text'));
    expect(screen.getByRole('button', { name: t('gameMenu.home') })).toBeDefined();
  });
});
