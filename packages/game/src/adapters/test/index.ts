/**
 * @thelever-app/game/contracts
 *
 * The tests every adapter of the Game ports must pass, in memory or in PostgreSQL. Only for tests.
 */
export { describeRoomRepositoryContract } from './room-repository.contract.ts';
export { describeGameRepositoryContract } from './game-repository.contract.ts';
export { describeDilemmaLikesContract } from './dilemma-likes.contract.ts';
export { CONTRACT_DILEMMAS, describeDilemmaCatalogContract } from './dilemma-catalog.contract.ts';
export {
  describeSentGameRepositoryContract,
  sentGame as contractSentGame,
} from './sent-game-repository.contract.ts';
export {
  describeLeagueRepositoryContract,
  league as contractLeague,
  leagueDay as contractLeagueDay,
} from './league-repository.contract.ts';
export {
  describeHistoryRepositoryContract,
  historyEntry as contractHistoryEntry,
} from './history-repository.contract.ts';
