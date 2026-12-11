import {
  CopyConsentUseCase,
  MergeIdentityUseCase as MergeConsentUseCase,
} from '@thelever-app/consent';
import { MergeIdentityUseCase as MergeDilemmasUseCase } from '@thelever-app/dilemmas';
import { EraseAnalyticsDataUseCase } from '@thelever-app/analytics';
import {
  ForgottenPlayersUseCase,
  GetHistoryUseCase,
  KeepHistoryUseCase,
  MergeIdentityUseCase as MergeGameUseCase,
} from '@thelever-app/game';
import {
  MergeDeviceIntoAccountUseCase,
  type PersonalDataStore,
  SignOutUseCase,
} from '@thelever-app/identity';
import { AnalyticsEventsInAnalytics } from '@thelever-app/integrations/consent';
import { consentKeptOnSigningOut, followsTheAccount } from '@thelever-app/integrations/identity';
import { MergeIdentityUseCase as MergeModerationUseCase } from '@thelever-app/moderation';
import { CryptoRandomness } from '../rooms/crypto-randomness.ts';
import type { RunCommand } from '../rooms/run-command.ts';
import { eraseGameDataOf, type PrivacyDependencies } from './privacy.ts';

/**
 * What the room server does with the accounts: a device that signs in passes its data to the
 * account, one that signs out keeps a copy of what the account accepted, and the history of the
 * games of each account.
 */
export interface AccountUseCases {
  readonly mergeDeviceIntoAccount: MergeDeviceIntoAccountUseCase;
  readonly signOut: SignOutUseCase;
  readonly keepHistory: KeepHistoryUseCase;
  readonly getHistory: GetHistoryUseCase;
  readonly forgottenPlayers: ForgottenPlayersUseCase;
}

/**
 * The data of every context that follow the account, in one command; then the identity of the
 * device leaves the authentication provider.
 */
export function accountUseCases(
  dependencies: PrivacyDependencies,
  identityProvider: PersonalDataStore,
  runCommand: RunCommand,
): AccountUseCases {
  const { analyticsObjections, analyticsEvents, history, clock } = dependencies;
  const consents = [
    consentKeptOnSigningOut(new CopyConsentUseCase(dependencies.acceptances, analyticsObjections)),
  ];
  const randomness = new CryptoRandomness();
  return {
    mergeDeviceIntoAccount: new MergeDeviceIntoAccountUseCase({
      accounts: dependencies.accounts,
      data: [
        followsTheAccount(
          new MergeConsentUseCase(
            analyticsObjections,
            new AnalyticsEventsInAnalytics(new EraseAnalyticsDataUseCase(analyticsEvents)),
          ),
        ),
        followsTheAccount(
          new MergeDilemmasUseCase(dependencies.worldResults, dependencies.dailyVotes),
        ),
        followsTheAccount(
          new MergeModerationUseCase({
            issues: dependencies.issues,
            notices: dependencies.moderationNotices,
          }),
        ),
        followsTheAccount(
          new MergeGameUseCase({
            rooms: dependencies.roomRepository,
            sentGames: dependencies.sentGameRepository,
            leagues: dependencies.leagueRepository,
            likes: dependencies.likes,
            history,
            eraseGameData: eraseGameDataOf(dependencies),
          }),
        ),
      ],
      identityProvider,
      firstAccesses: dependencies.firstAccesses,
      consents,
      clock,
      randomness,
      runCommand,
    }),
    signOut: new SignOutUseCase({
      firstAccesses: dependencies.firstAccesses,
      data: consents,
      clock,
      randomness,
    }),
    keepHistory: new KeepHistoryUseCase(history),
    getHistory: new GetHistoryUseCase(history),
    forgottenPlayers: new ForgottenPlayersUseCase(history),
  };
}
