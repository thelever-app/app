import { DilemmaNotSuitableError } from '../../../domain/errors/dilemma-not-suitable.error.ts';
import { describe, expect, it } from 'vitest';
import { InMemoryDilemmaLikes } from '../../../adapters/in-memory/in-memory-dilemma-likes.ts';
import { InMemoryDilemmaReports } from '../../../adapters/in-memory/in-memory-dilemma-reports.ts';
import { InMemorySealProvider } from '../../../adapters/in-memory/in-memory-seal-provider.ts';
import { InMemoryPlayedGames } from '../../../adapters/in-memory/in-memory-played-games.ts';
import { InMemorySentGameRepository } from '../../../adapters/in-memory/in-memory-sent-game-repository.ts';
import { InMemoryUsage } from '../../../adapters/in-memory/in-memory-usage.ts';
import { ManualClock } from '../../../adapters/in-memory/manual-clock.ts';
import { SequentialIdGenerator } from '../../../adapters/in-memory/sequential-id-generator.ts';
import { SequentialLinkIdGenerator } from '../../../adapters/in-memory/sequential-link-id-generator.ts';
import { SequentialRandomness } from '../../../adapters/in-memory/sequential-randomness.ts';
import { AdultsOnlySentGameError } from '../../../domain/errors/adults-only-sent-game.error.ts';
import { InvalidRoomSettingError } from '../../../domain/errors/invalid-room-setting.error.ts';
import { NotAMemberError } from '../../../domain/errors/not-a-member.error.ts';
import { SomeoneElseAnsweredError } from '../../../domain/errors/someone-else-answered.error.ts';
import { NotTheSenderError } from '../../../domain/errors/not-the-sender.error.ts';
import { SentGameNotFoundError } from '../../../domain/errors/sent-game-not-found.error.ts';
import type { Seal } from '../../../domain/vos/answer.vo.ts';
import { InMemoryGameRepository } from '../../../adapters/in-memory/in-memory-game-repository.ts';
import { InMemoryPlayerNotifier } from '../../../adapters/in-memory/in-memory-player-notifier.ts';
import { InMemoryHistoryRepository } from '../../../adapters/in-memory/in-memory-history-repository.ts';
import { InMemoryLeagueRepository } from '../../../adapters/in-memory/in-memory-league-repository.ts';
import { InMemoryRoomRepository } from '../../../adapters/in-memory/in-memory-room-repository.ts';
import { EraseGameDataUseCase } from '../../use-cases/erase-game-data.use-case.ts';
import { MergeIdentityUseCase } from '../../use-cases/merge-identity.use-case.ts';
import { AnswerSentDilemmaUseCase } from '../../use-cases/answer-sent-dilemma.use-case.ts';
import { ClaimNicknameUseCase } from '../../use-cases/claim-nickname.use-case.ts';
import { CloseSentGamesUseCase } from '../../use-cases/close-sent-games.use-case.ts';
import { GetSentGamePreviewUseCase } from '../../use-cases/get-sent-game-preview.use-case.ts';
import { GetSentGameUseCase } from '../../use-cases/get-sent-game.use-case.ts';
import { LetGoOfNicknameUseCase } from '../../use-cases/let-go-of-nickname.use-case.ts';
import { ListYourSentGamesUseCase } from '../../use-cases/list-your-sent-games.use-case.ts';
import { PlayAgainUseCase } from '../../use-cases/play-again.use-case.ts';
import { SitOutUseCase } from '../../use-cases/sit-out.use-case.ts';
import { StopWaitingUseCase } from '../../use-cases/stop-waiting.use-case.ts';
import { WaitAgainUseCase } from '../../use-cases/wait-again.use-case.ts';
import { DeleteSentGameUseCase } from '../../use-cases/delete-sent-game.use-case.ts';
import { CloseNowUseCase } from '../../use-cases/close-now.use-case.ts';
import { RecordSentGameShareUseCase } from '../../use-cases/record-sent-game-share.use-case.ts';
import { ReportSentDilemmaUseCase } from '../../use-cases/report-sent-dilemma.use-case.ts';
import { SearchDilemmasToSendUseCase } from '../../use-cases/search-dilemmas-to-send.use-case.ts';
import { SendGameUseCase, type SentGameSettingsInput } from '../../use-cases/send-game.use-case.ts';
import { SkipSentDilemmaUseCase } from '../../use-cases/skip-sent-dilemma.use-case.ts';
import { CANDIDATES_PER_ROUND, EXPLORATION_SLOTS, lobbyCatalog } from '../support/test-catalog.ts';

const ADULT: Seal = {
  gameConsentVersion: 'TestGameConsentVersion',
  researchConsentVersion: null,
  commercialLicenceConsentVersion: null,
  underEighteen: false,
  objectsToAnalytics: false,
};
const MINOR: Seal = { ...ADULT, underEighteen: true };
const DAY_MS = 24 * 60 * 60 * 1000;
const KEPT_AFTER_CLOSING_MS = 23 * 60 * 60 * 1000;

function arrange() {
  const repository = new InMemorySentGameRepository();
  const catalog = lobbyCatalog();
  const sealProvider = new InMemorySealProvider(
    new Map([
      ['TestAnaIdentity', ADULT],
      ['TestLuisIdentity', ADULT],
      ['TestMartaIdentity', ADULT],
      ['TestPabloIdentity', ADULT],
      ['TestMinorIdentity', MINOR],
    ]),
  );
  const clock = new ManualClock(new Date('2026-12-02T15:00:00Z'));
  const usage = new InMemoryUsage();
  const reports = new InMemoryDilemmaReports();
  const played = new InMemoryPlayedGames();
  const send = new SendGameUseCase(
    {
      repository,
      dilemmaCatalog: catalog,
      sealProvider,
      idGenerator: new SequentialIdGenerator(),
      linkIdGenerator: new SequentialLinkIdGenerator(),
      randomness: new SequentialRandomness(),
      clock,
      usage,
    },
    EXPLORATION_SLOTS,
    CANDIDATES_PER_ROUND,
  );
  const get = new GetSentGameUseCase({
    repository,
    dilemmaCatalog: catalog,
    likes: new InMemoryDilemmaLikes(),
    sealProvider,
    clock,
  });
  return {
    repository,
    clock,
    usage,
    reports,
    send,
    get,
    claim: new ClaimNicknameUseCase(repository, sealProvider, usage),
    answer: new AnswerSentDilemmaUseCase(repository, sealProvider, clock, usage),
    report: new ReportSentDilemmaUseCase(repository, reports, clock),
    skip: new SkipSentDilemmaUseCase(repository, clock, usage),
    share: new RecordSentGameShareUseCase(repository, usage),
    played,
    close: new CloseSentGamesUseCase(repository, clock, usage, played),
    search: new SearchDilemmasToSendUseCase(catalog, sealProvider),
    preview: new GetSentGamePreviewUseCase(repository, clock),
    yours: new ListYourSentGamesUseCase(repository, clock),
    letGo: new LetGoOfNicknameUseCase(repository, clock),
    sitOut: new SitOutUseCase(repository, clock, usage),
    playAgain: new PlayAgainUseCase(repository, clock),
    stopWaiting: new StopWaitingUseCase(repository, clock, usage),
    waitAgain: new WaitAgainUseCase(repository, clock),
    remove: new DeleteSentGameUseCase(repository, clock),
    closeNow: new CloseNowUseCase(repository, clock, usage),
  };
}

type Arranged = ReturnType<typeof arrange>;

async function anaSends(
  { send }: Arranged,
  {
    ambience = 'classic',
    others = ['Luis', 'Marta', 'Pablo'],
    deadlineHours = 24,
    name,
    predictions = 'everyone',
  }: {
    readonly ambience?: string;
    readonly others?: readonly string[];
    readonly deadlineHours?: number;
    readonly name?: string;
    readonly predictions?: string;
  } = {},
) {
  return send.execute({
    identity: 'TestAnaIdentity',
    senderNickname: 'Ana',
    senderAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
    memberNicknames: others,
    ambience,
    deadlineHours,
    predictions,
    deadlineText: 'mañana a las 16:00',
    dilemmaLanguage: 'es',
    ...(name !== undefined && { name }),
  });
}

async function memberIdOf(arranged: Arranged, sentGameId: string, nickname: string) {
  const view = await arranged.get.execute({
    identity: 'TestAnaIdentity',
    sentGameId,
    language: 'es',
  });
  return view.members.find((member) => member.nickname === nickname)!.memberId;
}

/** The member answers every dilemma they have left, voting the first option and predicting it of everyone. */
async function finishes(arranged: Arranged, sentGameId: string, identity: string) {
  const view = await arranged.get.execute({ identity, sentGameId, language: 'es' });
  for (const dilemma of view.you!.dilemmas.slice(view.you!.nextPosition ?? Infinity)) {
    const option = dilemma.options[0]!.optionId;
    await arranged.answer.execute({
      identity,
      sentGameId,
      dilemmaId: dilemma.dilemmaId,
      answer: {
        vote: dilemma.personInTheGap === view.you!.memberId ? null : option,
        votePredictions: dilemma.playersToPredict.map((playerId) => ({ playerId, vote: option })),
        ready: view.settings.variant === 'anonymous',
      },
    });
  }
}

describe('Sending a game to the group', () => {
  it('sends a game of 5 dilemmas from the ambience, with a deadline, and records it', async () => {
    const arranged = arrange();

    const { sentGameId, deadlineAt } = await anaSends(arranged);

    const view = await arranged.get.execute({
      identity: 'TestAnaIdentity',
      sentGameId,
      language: 'es',
    });
    expect(deadlineAt).toEqual(new Date('2026-12-03T15:00:00Z'));
    expect(view.dilemmaCount).toBe(5);
    expect(view.settings.ambience).toBe('classic');
    expect(view.members.map(({ nickname, claimed }) => [nickname, claimed])).toEqual([
      ['Ana', true],
      ['Luis', false],
      ['Marta', false],
      ['Pablo', false],
    ]);
    expect(view.you?.nextPosition).toBe(0);
    expect(arranged.usage.facts).toContainEqual({
      kind: 'sent-game-sent',
      identity: 'TestAnaIdentity',
      sentGameId,
      members: 4,
      deadlineHours: 24,
      fromAnother: false,
      fromDilemma: null,
      fromRoom: false,
    });
  });

  it('sends at most 8 dilemmas', async () => {
    const arranged = arrange();
    const random = {
      origin: 'random' as const,
      categories: null,
      content: { age: 'any' as const, compromising: 'any' as const },
    };
    const sendWith = (rounds: number) =>
      arranged.send.execute({
        identity: 'TestAnaIdentity',
        senderNickname: 'Ana',
        senderAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
        memberNicknames: ['Luis'],
        ambience: 'classic',
        settings: {
          variant: 'nominal',
          adultsOnly: false,
          compromisingDilemmas: false,
          newDilemmas: false,
          rounds: Array.from({ length: rounds }, () => random),
        },
        deadlineHours: 72,
        predictions: 'everyone',
        deadlineText: 'hoy a las 22:00',
        dilemmaLanguage: 'es',
      });

    await sendWith(8);
    await expect(sendWith(9)).rejects.toThrow(InvalidRoomSettingError);
  });

  it('sends nothing for adults if the sender is under 18', async () => {
    const arranged = arrange();

    await expect(
      arranged.send.execute({
        identity: 'TestMinorIdentity',
        senderNickname: 'Ana',
        senderAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
        memberNicknames: ['Luis'],
        ambience: 'spicy',
        deadlineHours: 24,
        predictions: 'everyone',
        deadlineText: 'mañana a las 16:00',
        dilemmaLanguage: 'es',
      }),
    ).rejects.toThrow(AdultsOnlySentGameError);
  });

  it('leaves out the dilemmas the sender played', async () => {
    const arranged = arrange();
    const played = Array.from({ length: 10 }, (_, index) => `TestCatalog${index + 1}`);

    const { sentGameId } = await arranged.send.execute({
      identity: 'TestAnaIdentity',
      senderNickname: 'Ana',
      senderAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
      memberNicknames: ['Luis'],
      ambience: 'classic',
      deadlineHours: 72,
      predictions: 'everyone',
      deadlineText: 'mañana a las 16:00',
      dilemmaLanguage: 'es',
      playedDilemmaIds: played,
    });

    const game = await arranged.repository.findById(sentGameId);
    expect(game?.dilemmas.map(({ dilemmaId }) => dilemmaId)).not.toEqual(
      expect.arrayContaining(played.slice(0, 1)),
    );
  });
});

describe('Sending a game with the settings the sender changed', () => {
  const changed = {
    variant: 'nominal' as const,
    adultsOnly: false,
    compromisingDilemmas: false,
    newDilemmas: false,
    rounds: [
      { origin: 'specific' as const, dilemmaId: 'TestHonesty1' },
      {
        origin: 'random' as const,
        categories: null,
        content: { age: 'adults-only' as const, compromising: 'any' as const },
      },
    ],
  };

  it('plays the rounds the sender set, a specific dilemma first', async () => {
    const arranged = arrange();

    const { sentGameId } = await arranged.send.execute({
      identity: 'TestAnaIdentity',
      senderNickname: 'Ana',
      senderAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
      memberNicknames: ['Luis'],
      ambience: 'classic',
      settings: changed,
      deadlineHours: 72,
      predictions: 'everyone',
      deadlineText: 'mañana a las 16:00',
      dilemmaLanguage: 'es',
    });

    const game = await arranged.repository.findById(sentGameId);
    expect(game?.dilemmas.map(({ dilemmaId }) => dilemmaId)[0]).toBe('TestHonesty1');
    expect(game?.dilemmas).toHaveLength(2);
    expect(game?.settings.play.rounds[1]).toMatchObject({ content: { age: 'any' } });
    expect(game?.settings.deadlineHours).toBe(72);
  });

  it('plays first a dilemma still in exploration, as a game played it', async () => {
    const arranged = arrange();

    const { sentGameId } = await arranged.send.execute({
      identity: 'TestAnaIdentity',
      senderNickname: 'Ana',
      senderAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
      memberNicknames: ['Luis'],
      ambience: 'classic',
      settings: { ...changed, rounds: [{ origin: 'specific', dilemmaId: 'TestNew1' }] },
      deadlineHours: 24,
      predictions: 'everyone',
      deadlineText: 'mañana a las 16:00',
      dilemmaLanguage: 'es',
      fromDilemma: 'room',
    });

    const game = await arranged.repository.findById(sentGameId);
    expect(game?.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['TestNew1']);
  });

  it.each([
    ['plays first a private dilemma of the sender, as private', 'TestLuisIdentity', true],
    ['refuses a private dilemma of another player', 'TestAnaIdentity', false],
  ])('%s', async (_case, identity, sent) => {
    const arranged = arrange();

    const sending = arranged.send.execute({
      identity,
      senderNickname: 'Luis',
      senderAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
      memberNicknames: ['Ana'],
      ambience: 'classic',
      settings: { ...changed, rounds: [{ origin: 'specific', dilemmaId: 'TestLuisPrivate1' }] },
      deadlineHours: 24,
      predictions: 'everyone',
      deadlineText: 'mañana a las 16:00',
      dilemmaLanguage: 'es',
    });

    if (!sent) {
      await expect(sending).rejects.toThrow(DilemmaNotSuitableError);
      return;
    }
    const game = await arranged.repository.findById((await sending).sentGameId);
    expect(game?.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(['TestLuisPrivate1']);
    expect(game?.settings.play.rounds[0]).toMatchObject({ dilemma: { private: true } });
  });

  it('records the result whose dilemma the sender sends to a group', async () => {
    const arranged = arrange();

    const { sentGameId } = await arranged.send.execute({
      identity: 'TestAnaIdentity',
      senderNickname: 'Ana',
      senderAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
      memberNicknames: ['Luis'],
      ambience: 'classic',
      settings: changed,
      deadlineHours: 72,
      predictions: 'everyone',
      deadlineText: 'mañana a las 16:00',
      dilemmaLanguage: 'es',
      fromDilemma: 'daily',
    });

    expect(arranged.usage.facts).toContainEqual(
      expect.objectContaining({ kind: 'sent-game-sent', sentGameId, fromDilemma: 'daily' }),
    );
  });

  it('has no new round', async () => {
    const arranged = arrange();

    await expect(
      arranged.send.execute({
        identity: 'TestAnaIdentity',
        senderNickname: 'Ana',
        senderAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
        memberNicknames: ['Luis'],
        ambience: 'classic',
        settings: {
          ...changed,
          rounds: [{ origin: 'new' }] as unknown as SentGameSettingsInput['rounds'],
        },
        deadlineHours: 24,
        predictions: 'everyone',
        deadlineText: 'mañana a las 16:00',
        dilemmaLanguage: 'es',
      }),
    ).rejects.toThrow(InvalidRoomSettingError);
  });
});

describe('Playing a sent game', () => {
  it('shows the members to who opens the link, but nothing of the game until they claim one', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);

    const view = await arranged.get.execute({
      identity: 'TestLuisIdentity',
      sentGameId,
      language: 'es',
    });

    expect(view.sender.nickname).toBe('Ana');
    expect(view.you).toBeNull();
    expect(view.result).toBeNull();
  });

  it('lets who opens the link claim a free nickname, and records it', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');

    await arranged.claim.execute({ identity: 'TestLuisIdentity', sentGameId, memberId: luis });

    const view = await arranged.get.execute({
      identity: 'TestLuisIdentity',
      sentGameId,
      language: 'es',
    });
    expect(view.you?.memberId).toBe(luis);
    expect(view.you?.dilemmas[0]?.playersToPredict).toHaveLength(3);
    expect(arranged.usage.facts).toContainEqual({
      kind: 'sent-game-claimed',
      identity: 'TestLuisIdentity',
      sentGameId,
    });
  });

  it('gives the member the avatar the device chose with the nickname', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');

    await arranged.claim.execute({
      identity: 'TestLuisIdentity',
      sentGameId,
      memberId: luis,
      avatar: { face: 'face-07', hair: 'hair-07', color: 'coral' },
    });

    const view = await arranged.get.execute({
      identity: 'TestLuisIdentity',
      sentGameId,
      language: 'es',
    });
    expect(view.members.find(({ memberId }) => memberId === luis)?.avatar).toEqual({
      face: 'face-07',
      hair: 'hair-07',
      color: 'coral',
    });
  });

  it('shows nothing of a game for adults to who is under 18', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged, { ambience: 'spicy' });

    await expect(
      arranged.get.execute({ identity: 'TestMinorIdentity', sentGameId, language: 'es' }),
    ).rejects.toThrow(AdultsOnlySentGameError);
  });

  it('says a link that matches no sent game does not exist', async () => {
    const arranged = arrange();

    await expect(
      arranged.get.execute({
        identity: 'TestLuisIdentity',
        sentGameId: 'TestMissing',
        language: 'es',
      }),
    ).rejects.toThrow(SentGameNotFoundError);
  });

  it('only takes answers from a device that claimed a nickname', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);

    await expect(
      arranged.answer.execute({
        identity: 'TestLuisIdentity',
        sentGameId,
        dilemmaId: 'TestCatalog1',
        answer: { vote: 'TestOption' },
      }),
    ).rejects.toThrow(NotAMemberError);
  });

  it('closes once every member finished, records who finished and the closing, and shows the result', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged, { others: ['Luis'] });
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');
    await arranged.claim.execute({ identity: 'TestLuisIdentity', sentGameId, memberId: luis });
    await finishes(arranged, sentGameId, 'TestAnaIdentity');

    const waiting = await arranged.get.execute({
      identity: 'TestAnaIdentity',
      sentGameId,
      language: 'es',
    });
    expect(waiting.closed).toBe(false);
    expect(
      waiting.members.filter(({ finished }) => !finished).map(({ nickname }) => nickname),
    ).toEqual(['Luis']);

    arranged.clock.advance(60 * 60 * 1000);
    await finishes(arranged, sentGameId, 'TestLuisIdentity');

    const view = await arranged.get.execute({
      identity: 'TestLuisIdentity',
      sentGameId,
      language: 'es',
    });
    expect(view.closed).toBe(true);
    expect(view.result?.reveals).toHaveLength(5);
    expect(view.result?.ranking).toHaveLength(2);
    expect(view.deletedAt).toEqual(new Date('2026-12-03T15:00:00Z'));
    expect(arranged.usage.facts.filter(({ kind }) => kind === 'sent-game-finished')).toHaveLength(
      2,
    );
    expect(arranged.usage.facts).toContainEqual({
      kind: 'sent-game-closed',
      identities: ['TestAnaIdentity', 'TestLuisIdentity'],
      sentGameId,
      by: 'everyone',
      members: 2,
      msToClose: 60 * 60 * 1000,
    });
  });

  it('reports a dilemma to Moderation and lets the member skip it as offensive', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    const view = await arranged.get.execute({
      identity: 'TestAnaIdentity',
      sentGameId,
      language: 'es',
    });
    const dilemmaId = view.you!.dilemmas[0]!.dilemmaId;

    await arranged.report.execute({
      identity: 'TestAnaIdentity',
      sentGameId,
      dilemmaId,
      reason: 'offensive',
      language: 'es',
    });
    await arranged.skip.execute({ identity: 'TestAnaIdentity', sentGameId, dilemmaId });

    const after = await arranged.get.execute({
      identity: 'TestAnaIdentity',
      sentGameId,
      language: 'es',
    });
    expect(after.you?.nextPosition).toBe(1);
    expect(arranged.reports.reports).toHaveLength(1);
  });

  it('records a reminder to the group', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);

    await arranged.share.execute({ identity: 'TestAnaIdentity', sentGameId, what: 'reminder' });

    expect(arranged.usage.facts).toContainEqual({
      kind: 'sent-game-shared',
      identity: 'TestAnaIdentity',
      sentGameId,
      what: 'reminder',
    });
  });
});

describe('Closing and deleting sent games', () => {
  it('hands over what was played just before deleting it, once', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    const luisId = await memberIdOf(arranged, sentGameId, 'Luis');
    await arranged.claim.execute({
      identity: 'TestLuisIdentity',
      sentGameId,
      memberId: luisId,
    });
    await finishes(arranged, sentGameId, 'TestLuisIdentity');
    arranged.clock.advance(DAY_MS);
    await arranged.close.execute();
    expect(arranged.played.alone).toEqual([]);
    arranged.clock.advance(DAY_MS);

    await arranged.close.execute();
    await arranged.close.execute();

    expect(arranged.played.alone).toHaveLength(1);
    const [game] = arranged.played.alone;
    expect(game).toMatchObject({
      sentAt: new Date('2026-12-02T15:00:00Z'),
      variant: 'nominal',
      ambience: 'classic',
      dilemmaLanguage: 'es',
      timePerDilemmaSeconds: null,
    });
    expect(game?.players.map(({ identity }) => identity)).toEqual([
      'TestAnaIdentity',
      'TestLuisIdentity',
      null,
      null,
    ]);
    expect(game?.dilemmas).toHaveLength(5);
    for (const dilemma of game!.dilemmas) {
      expect(dilemma).toMatchObject({ origin: 'random', private: false, revealedBy: null });
      // The members nobody claimed did nothing, not even let their time run out.
      expect(new Set(dilemma.answers.map(({ playerId }) => playerId)).size).toBeLessThanOrEqual(2);
      const luis = dilemma.answers.find(({ playerId }) => playerId === luisId);
      expect(luis?.seal).toEqual(ADULT);
      expect(luis?.vote === null).toBe(dilemma.personInTheGap === luisId);
    }
    const ofAna = game!.dilemmas.flatMap(({ answers }) =>
      answers.filter(({ playerId }) => playerId === game!.players[0]!.playerId),
    );
    expect(new Set(ofAna.map(({ didNotVote }) => didNotVote))).toEqual(new Set(['not-answered']));
  });

  it('records the closing by the deadline, then deletes the game 23 hours later', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);

    arranged.clock.advance(DAY_MS);
    const closing = await arranged.close.execute();
    arranged.clock.advance(KEPT_AFTER_CLOSING_MS - 1);
    const early = await arranged.close.execute();
    arranged.clock.advance(1);
    const deleting = await arranged.close.execute();

    expect(closing).toEqual({ closedIds: [sentGameId], deletedIds: [] });
    expect(early).toEqual({ closedIds: [], deletedIds: [] });
    expect(deleting).toEqual({ closedIds: [], deletedIds: [sentGameId] });
    expect(await arranged.repository.findById(sentGameId)).toBeUndefined();
    expect(arranged.usage.facts).toContainEqual({
      kind: 'sent-game-closed',
      identities: ['TestAnaIdentity'],
      sentGameId,
      by: 'deadline',
      members: 4,
      msToClose: DAY_MS,
    });
  });
});

describe('Erasing the game data of an identity', () => {
  it('frees the member they claimed in each sent game, without their answers', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');
    await arranged.claim.execute({ identity: 'TestLuisIdentity', sentGameId, memberId: luis });
    await finishes(arranged, sentGameId, 'TestLuisIdentity');
    const erase = new EraseGameDataUseCase(
      new InMemoryRoomRepository(),
      new InMemoryGameRepository(),
      new InMemoryPlayerNotifier(),
      arranged.clock,
      new SequentialRandomness(),
      arranged.repository,
    );

    await erase.execute('TestLuisIdentity');

    const game = await arranged.repository.findById(sentGameId);
    expect(game?.memberOf('TestLuisIdentity')).toBeNull();
    expect(game?.answersOf(luis)).toEqual([]);
  });
});

describe('Merging a device into its account', () => {
  it('makes the member the device claimed in each sent game the member of the account', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');
    await arranged.claim.execute({ identity: 'TestLuisIdentity', sentGameId, memberId: luis });
    const merge = new MergeIdentityUseCase({
      rooms: new InMemoryRoomRepository(),
      sentGames: arranged.repository,
      leagues: new InMemoryLeagueRepository(),
      likes: new InMemoryDilemmaLikes(),
      history: new InMemoryHistoryRepository(),
      eraseGameData: { execute: async () => undefined },
    });

    await merge.execute({ from: 'TestLuisIdentity', into: 'TestLuisAccount' });

    const game = await arranged.repository.findById(sentGameId);
    expect(game?.memberOf('TestLuisAccount')?.id).toBe(luis);
    expect(game?.memberOf('TestLuisIdentity')).toBeNull();
  });
});

describe('Searching the dilemmas to send', () => {
  it('finds only dilemmas of the catalog that suit the game the sender sets up', async () => {
    const { search } = arrange();

    const { dilemmas } = await search.execute({
      identity: 'TestAnaIdentity',
      language: 'es',
      adultsOnly: false,
      compromisingDilemmas: false,
    });

    const ids = dilemmas.map(({ dilemmaId }) => dilemmaId);
    expect(ids).not.toContain('TestNew1');
    expect(ids).not.toContain('TestCompromising1');
    expect(dilemmas.every(({ minimumAge }) => minimumAge === 16)).toBe(true);
  });

  it('finds those for adults in a game for adults, never for someone under 18', async () => {
    const { search } = arrange();
    const forAdults = {
      language: 'es',
      adultsOnly: true,
      compromisingDilemmas: true,
    };

    const adult = await search.execute({ identity: 'TestAnaIdentity', ...forAdults });
    const minor = await search.execute({ identity: 'TestMinorIdentity', ...forAdults });

    expect(adult.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual(
      expect.arrayContaining(['TestCatalog1', 'TestCompromising1']),
    );
    expect(minor.dilemmas.every(({ minimumAge }) => minimumAge === 16)).toBe(true);
  });

  it('finds only the dilemmas with what is searched and of the category given', async () => {
    const { search } = arrange();
    const settings = {
      identity: 'TestAnaIdentity',
      language: 'es',
      adultsOnly: true,
      compromisingDilemmas: false,
    };

    const family = await search.execute({ ...settings, text: 'family' });
    const honesty = await search.execute({ ...settings, category: 'honesty' });

    expect(family.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual([
      'TestCatalog3',
      'TestCatalog4',
      'TestCatalog5',
    ]);
    expect(honesty.dilemmas.map(({ dilemmaId }) => dilemmaId)).toEqual([
      'TestHonesty1',
      'TestHonesty2',
    ]);
  });
});

describe('The preview of the link to a sent game', () => {
  it('tells who sent it and what it plays, in the language of the sender', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged, { ambience: 'spicy' });

    const preview = await arranged.preview.execute(sentGameId);

    expect(preview).toEqual({
      name: null,
      senderNickname: 'Ana',
      senderAvatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
      ambience: 'spicy',
      dilemmaCount: 5,
      adultsOnly: true,
      deadlineText: 'mañana a las 16:00',
      language: 'es',
    });
  });

  it('no longer says when it closes once closed', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    arranged.clock.advance(DAY_MS);

    const preview = await arranged.preview.execute(sentGameId);

    expect(preview?.deadlineText).toBeNull();
  });

  it('tells nothing of a link that leads to no game', async () => {
    const { preview } = arrange();

    expect(await preview.execute('TestUnknownSentGame')).toBeNull();
  });
});

describe('The sent games of a device', () => {
  it('lists the games where it claimed a member, with where the member stands', async () => {
    const arranged = arrange();
    const { sentGameId, deadlineAt } = await anaSends(arranged);
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');
    await arranged.claim.execute({ identity: 'TestLuisIdentity', sentGameId, memberId: luis });

    const luisGames = await arranged.yours.execute({ identity: 'TestLuisIdentity' });
    const martaGames = await arranged.yours.execute({ identity: 'TestMartaIdentity' });

    expect(luisGames).toEqual([
      {
        sentGameId,
        name: null,
        sender: {
          nickname: 'Ana',
          avatar: { face: 'face-01', hair: 'hair-01', color: 'turquoise' },
        },
        state: 'your-turn',
        dilemmaCount: 5,
        dilemmasLeft: 5,
        waitingFor: ['Ana', 'Marta', 'Pablo'],
        finishedCount: 0,
        memberCount: 4,
        deadlineAt: new Date(deadlineAt),
      },
    ]);
    expect(martaGames).toEqual([]);
  });

  it('puts first the games where it is their turn, then those with the result, then those that wait', async () => {
    const arranged = arrange();
    const waiting = await anaSends(arranged, { deadlineHours: 24 });
    const result = await anaSends(arranged, { deadlineHours: 24 });
    const yourTurn = await anaSends(arranged, { deadlineHours: 168 });
    await finishes(arranged, waiting.sentGameId, 'TestAnaIdentity');
    await finishes(arranged, result.sentGameId, 'TestAnaIdentity');
    for (const nickname of ['Luis', 'Marta', 'Pablo']) {
      const memberId = await memberIdOf(arranged, result.sentGameId, nickname);
      const identity = `Test${nickname}Identity`;
      await arranged.claim.execute({ identity, sentGameId: result.sentGameId, memberId });
      await finishes(arranged, result.sentGameId, identity);
    }

    const games = await arranged.yours.execute({ identity: 'TestAnaIdentity' });

    expect(games.map(({ sentGameId, state }) => [sentGameId, state])).toEqual([
      [yourTurn.sentGameId, 'your-turn'],
      [result.sentGameId, 'result'],
      [waiting.sentGameId, 'waiting'],
    ]);
    expect(games[1]).toMatchObject({ finishedCount: 4, memberCount: 4, waitingFor: [] });
  });
});

describe('Leaving a sent game', () => {
  it('lets the device let go of a nickname it has not played with, and choose again', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');
    await arranged.claim.execute({ identity: 'TestLuisIdentity', sentGameId, memberId: luis });
    const claimed = await arranged.get.execute({
      identity: 'TestLuisIdentity',
      sentGameId,
      language: 'es',
    });

    await arranged.letGo.execute({ identity: 'TestLuisIdentity', sentGameId });

    const view = await arranged.get.execute({
      identity: 'TestLuisIdentity',
      sentGameId,
      language: 'es',
    });
    expect(claimed.you?.canLetGoOfNickname).toBe(true);
    expect(view.you).toBeNull();
    expect(view.members.find(({ memberId }) => memberId === luis)?.claimed).toBe(false);
  });

  it('stops waiting for the sender who sits out, who still sees it on the home to manage it, until they play again', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);

    await arranged.sitOut.execute({ identity: 'TestAnaIdentity', sentGameId });
    const sittingOut = await arranged.get.execute({
      identity: 'TestAnaIdentity',
      sentGameId,
      language: 'es',
    });
    const [listed] = await arranged.yours.execute({ identity: 'TestAnaIdentity' });
    await arranged.playAgain.execute({ identity: 'TestAnaIdentity', sentGameId });
    const playing = await arranged.get.execute({
      identity: 'TestAnaIdentity',
      sentGameId,
      language: 'es',
    });

    expect(sittingOut.you).toMatchObject({ sittingOut: true, canLetGoOfNickname: false });
    expect(sittingOut.members.find(({ nickname }) => nickname === 'Ana')?.finished).toBe(true);
    expect(listed?.sentGameId).toBe(sentGameId);
    expect(playing.you).toMatchObject({ sittingOut: false, nextPosition: 0 });
  });

  it('closes the game, and records it, when the member who sits out was the last one missing', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged, { others: ['Luis'] });
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');
    await arranged.claim.execute({ identity: 'TestLuisIdentity', sentGameId, memberId: luis });
    await finishes(arranged, sentGameId, 'TestAnaIdentity');

    await arranged.sitOut.execute({ identity: 'TestLuisIdentity', sentGameId });

    const view = await arranged.get.execute({
      identity: 'TestLuisIdentity',
      sentGameId,
      language: 'es',
    });
    expect(view.closed).toBe(true);
    expect(arranged.usage.facts).toContainEqual(
      expect.objectContaining({ kind: 'sent-game-closed', by: 'everyone' }),
    );
  });
});

describe('Managing a sent game', () => {
  it('shows the name the sender gave it, in the game, on the home and in the preview of its link', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged, { name: ' Cena del viernes ' });

    const view = await arranged.get.execute({
      identity: 'TestAnaIdentity',
      sentGameId,
      language: 'es',
    });
    const [listed] = await arranged.yours.execute({ identity: 'TestAnaIdentity' });
    const preview = await arranged.preview.execute(sentGameId);

    expect(view.name).toBe('Cena del viernes');
    expect(listed?.name).toBe('Cena del viernes');
    expect(preview?.name).toBe('Cena del viernes');
  });

  it('lets the sender stop waiting for a member still missing, who sees it, and wait again', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');
    await arranged.claim.execute({ identity: 'TestLuisIdentity', sentGameId, memberId: luis });
    const seenBy = (identity: string) =>
      arranged.get.execute({ identity, sentGameId, language: 'es' });
    const manage = { identity: 'TestAnaIdentity', sentGameId, memberId: luis, closing: false };

    await arranged.stopWaiting.execute(manage);

    const ana = await seenBy('TestAnaIdentity');
    const stopped = await seenBy('TestLuisIdentity');
    expect(ana.members.find(({ memberId }) => memberId === luis)).toMatchObject({
      finished: true,
      sittingOut: true,
      stoppedWaiting: true,
      dilemmasLeft: 5,
    });
    expect(
      stopped.members.every(
        ({ dilemmasLeft, stoppedWaiting }) => dilemmasLeft === null && stoppedWaiting === null,
      ),
    ).toBe(true);
    expect(stopped.members.find(({ memberId }) => memberId === luis)?.sittingOut).toBe(true);
    expect(stopped.you).toMatchObject({ stoppedWaiting: true, sittingOut: true });
    await expect(
      arranged.stopWaiting.execute({ ...manage, identity: 'TestLuisIdentity' }),
    ).rejects.toThrow(NotTheSenderError);

    await arranged.waitAgain.execute(manage);

    expect((await seenBy('TestLuisIdentity')).you).toMatchObject({
      stoppedWaiting: false,
      sittingOut: false,
    });
  });

  it('lets the sender delete it only while nobody else has answered', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');
    await arranged.claim.execute({ identity: 'TestLuisIdentity', sentGameId, memberId: luis });
    await finishes(arranged, sentGameId, 'TestAnaIdentity');
    const canDelete = async (identity: string) =>
      (await arranged.get.execute({ identity, sentGameId, language: 'es' })).canDelete;

    expect(await canDelete('TestAnaIdentity')).toBe(true);
    expect(await canDelete('TestLuisIdentity')).toBe(false);
    await expect(
      arranged.remove.execute({ identity: 'TestLuisIdentity', sentGameId }),
    ).rejects.toThrow(NotTheSenderError);
    await arranged.remove.execute({ identity: 'TestAnaIdentity', sentGameId });

    expect(await arranged.repository.findById(sentGameId)).toBeUndefined();
    expect(await arranged.yours.execute({ identity: 'TestLuisIdentity' })).toEqual([]);

    const another = await anaSends(arranged);
    const luisThere = await memberIdOf(arranged, another.sentGameId, 'Luis');
    await arranged.claim.execute({
      identity: 'TestLuisIdentity',
      sentGameId: another.sentGameId,
      memberId: luisThere,
    });
    await finishes(arranged, another.sentGameId, 'TestLuisIdentity');
    await expect(
      arranged.remove.execute({ identity: 'TestAnaIdentity', sentGameId: another.sentGameId }),
    ).rejects.toThrow(SomeoneElseAnsweredError);
  });

  it('does not ask on the home the sender who sits out to vote, who still manages it', async () => {
    const arranged = arrange();
    await anaSends(arranged);
    const [before] = await arranged.yours.execute({ identity: 'TestAnaIdentity' });

    await arranged.sitOut.execute({
      identity: 'TestAnaIdentity',
      sentGameId: before!.sentGameId,
    });

    const [listed] = await arranged.yours.execute({ identity: 'TestAnaIdentity' });
    expect(before?.state).toBe('your-turn');
    expect(listed?.state).toBe('waiting');
  });

  it('shows on the home of who sits out the result of the game, once out', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);
    const luis = await memberIdOf(arranged, sentGameId, 'Luis');
    await arranged.claim.execute({ identity: 'TestLuisIdentity', sentGameId, memberId: luis });
    await arranged.sitOut.execute({ identity: 'TestLuisIdentity', sentGameId });
    const whileOpen = await arranged.yours.execute({ identity: 'TestLuisIdentity' });

    await arranged.closeNow.execute({ identity: 'TestAnaIdentity', sentGameId });

    const once = await arranged.yours.execute({ identity: 'TestLuisIdentity' });
    expect(whileOpen).toEqual([]);
    expect(once.map(({ state }) => state)).toEqual(['result']);
  });

  it('lets the sender close it now, which is recorded as closed by the sender', async () => {
    const arranged = arrange();
    const { sentGameId } = await anaSends(arranged);

    await arranged.closeNow.execute({ identity: 'TestAnaIdentity', sentGameId });

    const view = await arranged.get.execute({
      identity: 'TestAnaIdentity',
      sentGameId,
      language: 'es',
    });
    expect(view.closed).toBe(true);
    expect(arranged.usage.facts).toContainEqual(
      expect.objectContaining({ kind: 'sent-game-closed', by: 'sender' }),
    );
  });
});
