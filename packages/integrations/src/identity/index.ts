/**
 * @thelever-app/integrations/identity
 *
 * What the Identity context gets from the other contexts: the personal data stores of each one,
 * on top of what it publishes (ADR 0001).
 */
export {
  analyticsPersonalData,
  consentPersonalData,
  datasetConsentsOfIdentity,
  dilemmasPersonalData,
  feedbackPersonalData,
  GameDataOfIdentityInGame,
  gamePersonalData,
  historyPersonalData,
  leaguePersonalData,
  IdentitiesOfEmailInModeration,
  moderationPersonalData,
  researchPersonalData,
} from './personal-data-stores.ts';
export { consentsToCopy, followsTheAccount } from './account-data.ts';
