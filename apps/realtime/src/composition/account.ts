import {
  CopyConsentUseCase,
  CopyResearchConsentUseCase,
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
  SendSignInLinkUseCase,
  type SignInLinkEmails,
  type SignInLinks,
  SignOutUseCase,
} from '@thelever-app/identity';
import { AnalyticsEventsInAnalytics } from '@thelever-app/integrations/consent';
import { consentsToCopy, followsTheAccount } from '@thelever-app/integrations/identity';
import { MergeIdentityUseCase as MergeModerationUseCase } from '@thelever-app/moderation';
import { RandomResearchIds } from '../first-access/random-research-ids.ts';
import { CryptoRandomness } from '../rooms/crypto-randomness.ts';
import type { RunCommand } from '../rooms/run-command.ts';
import { eraseGameDataOf, type PrivacyDependencies } from './privacy.ts';

/**
 * What the room server does with the accounts: the link to sign in goes by email, a device that
 * signs in passes its data to the account, one that signs out keeps a copy of what the account
 * accepted, and the history of the games of each account.
 */
export interface AccountUseCases {
  readonly sendSignInLink: SendSignInLinkUseCase;
  readonly mergeDeviceIntoAccount: MergeDeviceIntoAccountUseCase;
  readonly signOut: SignOutUseCase;
  readonly keepHistory: KeepHistoryUseCase;
  readonly getHistory: GetHistoryUseCase;
  readonly forgottenPlayers: ForgottenPlayersUseCase;
}

/** The authentication provider: its users, and the links to sign in it generates. */
export interface AccountProvider {
  readonly identityProvider: PersonalDataStore;
  readonly signInLinks: SignInLinks;
  readonly signInLinkEmails: SignInLinkEmails;
}

/**
 * The data of every context that follow the account, in one command; then the identity of the
 * device leaves the authentication provider.
 */
export function accountUseCases(
  dependencies: PrivacyDependencies,
  { identityProvider, signInLinks, signInLinkEmails }: AccountProvider,
  runCommand: RunCommand,
): AccountUseCases {
  const { analyticsObjections, analyticsEvents, history, clock } = dependencies;
  const consents = [
    consentsToCopy(new CopyConsentUseCase(dependencies.acceptances, analyticsObjections)),
  ];
  const randomness = new CryptoRandomness();
  return {
    sendSignInLink: new SendSignInLinkUseCase({ links: signInLinks, emails: signInLinkEmails }),
    mergeDeviceIntoAccount: new MergeDeviceIntoAccountUseCase({
      accounts: dependencies.accounts,
      data: [
        // The rooms before the consents, as who plays or deletes a room takes them: the other way
        // round, the two could wait for each other.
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
        followsTheAccount(
          new MergeConsentUseCase(
            analyticsObjections,
            new AnalyticsEventsInAnalytics(new EraseAnalyticsDataUseCase(analyticsEvents)),
            dependencies.researchConsents,
            clock,
          ),
        ),
        followsTheAccount(
          new MergeDilemmasUseCase(
            dependencies.worldResults,
            dependencies.dailyVotes,
            dependencies.dailyReminders,
            dependencies.worldPoints,
            dependencies.worldNicknames,
          ),
        ),
        followsTheAccount(
          new MergeModerationUseCase({
            issues: dependencies.issues,
            notices: dependencies.moderationNotices,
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
      // The device that signs out goes on with what the account answered to the research question
      // too; the one that signs in passes it to the account when their data are merged.
      consents: [
        ...consents,
        consentsToCopy(
          new CopyResearchConsentUseCase(dependencies.researchConsents, new RandomResearchIds()),
        ),
      ],
      clock,
      randomness,
    }),
    keepHistory: new KeepHistoryUseCase(history),
    getHistory: new GetHistoryUseCase(history),
    forgottenPlayers: new ForgottenPlayersUseCase(history),
  };
}
