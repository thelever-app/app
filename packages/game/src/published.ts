/**
 * @thelever-app/game/published
 *
 * The published language of the Game context: all another context may use of it (ADR 0001).
 * Plain data and the interfaces of its commands; its domain stays inside.
 */
export type {
  WithdrawNickname,
  WithdrawNicknameInput,
} from './application/use-cases/withdraw-nickname.use-case.ts';
export type {
  FindNicknameOfReference,
  NicknameOfReference,
} from './application/use-cases/find-nickname-of-reference.use-case.ts';
export type { EraseGameData } from './application/use-cases/erase-game-data.use-case.ts';
export type {
  ExportLikes,
  ForgetLikes,
  LikeData,
} from './application/use-cases/likes-personal-data.use-case.ts';
export type { MergeIdentity } from './application/use-cases/merge-identity.use-case.ts';
export type { GetHistory } from './application/use-cases/get-history.use-case.ts';
export type {
  HistoryDilemma,
  HistoryEntry,
  HistoryRankedPlayer,
} from './application/history-entry.ts';
export type {
  ListYourLeagues,
  YourLeague,
} from './application/use-cases/list-your-leagues.use-case.ts';
export type { CountDilemmaPlays } from './application/use-cases/count-dilemma-plays.use-case.ts';
export type {
  CountLikesAndAnswers,
  LikesAndAnswers,
} from './application/use-cases/count-likes-and-answers.use-case.ts';
export type { EmptyRoundsWith } from './application/use-cases/empty-rounds-with.use-case.ts';
export type { AnyDilemmaInPlay } from './application/use-cases/any-dilemma-in-play.use-case.ts';
export type {
  CountedDilemma,
  PlayedVersion,
  DilemmaPlayCounts,
} from './application/ports/dilemma-play-queries.port.ts';
