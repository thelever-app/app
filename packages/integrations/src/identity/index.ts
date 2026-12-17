/**
 * @thelever-app/integrations/identity
 *
 * What the Identity context gets from the other contexts: the personal data stores of each one,
 * on top of what it publishes (ADR 0001).
 */
export {
  analyticsPersonalData,
  consentPersonalData,
  dilemmasPersonalData,
  feedbackPersonalData,
  GameDataOfIdentityInGame,
  gamePersonalData,
  historyPersonalData,
  leaguePersonalData,
  IdentitiesOfEmailInModeration,
  moderationPersonalData,
} from './personal-data-stores.ts';
export { consentsToCopy, followsTheAccount } from './account-data.ts';
