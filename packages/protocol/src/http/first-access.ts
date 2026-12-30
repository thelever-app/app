import { z } from 'zod';
import { LanguageDto } from '../client-messages.ts';

/** Where the device is, as the first access keeps it: never its address. */
export const RegionDto = z.enum(['eea', 'rest-of-world', 'blocked']);

/** The legal documents the first access asks for, in the order it asks for them. */
export const LegalDocumentDto = z.enum(['terms-of-use', 'game-consent']);

/** The consents an adult may give for the dataset: neither is needed to play. */
export const DatasetConsentDto = z.enum(['research', 'commercial-licence']);

/** The version of the text of each of them. */
const DatasetConsentVersionsDto = z.strictObject({
  research: z.number().int().positive(),
  'commercial-licence': z.number().int().positive(),
});

/** What an adult answered to the research question. */
export const ResearchStatusDto = z.strictObject({
  /** The consents that stand. */
  given: z.array(DatasetConsentDto),
  /** Whether the research question was answered, so the app does not ask it again. */
  answered: z.boolean(),
  /** Whether the reminder is still to show at the end of a game. */
  reminderDue: z.boolean(),
  /** The version of each text to show and give. */
  current: DatasetConsentVersionsDto,
});

/**
 * GET /first-access, POST /first-access/age, POST /first-access/documents, POST /research-consent
 * and POST /research-consent/reminder: where the first access of whoever calls is. The first GET
 * begins it, in the region of the address of the call.
 */
export const FirstAccessResponseDto = z.strictObject({
  region: RegionDto,
  /** Stopped in a blocked country or under the minimum age, waiting for the age or the documents, or done. */
  step: z.enum(['blocked-country', 'age', 'under-minimum-age', 'documents', 'done']),
  /** Still to accept, in the order they are asked for. */
  pending: z.array(LegalDocumentDto),
  /** Of those, the ones accepted before in a version that is no longer enough. */
  changed: z.array(LegalDocumentDto),
  /** The version of each document to show and accept. */
  current: z.strictObject({
    'terms-of-use': z.number().int().nonnegative(),
    'game-consent': z.number().int().nonnegative(),
  }),
  underEighteen: z.boolean(),
  /** The earliest year of birth for which declaring the age also asks for the month. */
  monthOfBirthAskedFrom: z.number().int(),
  /** None for who is under 18, or has not declared their age: they are not asked. */
  research: ResearchStatusDto.nullable(),
});

/** POST /first-access/age: once and for good; the month only of who may be under 18. */
export const DeclareAgeRequestDto = z.strictObject({
  birthYear: z.number().int(),
  birthMonth: z.number().int().min(1).max(12).optional(),
});

/** POST /first-access/documents: the version of the document the app showed. */
export const AcceptDocumentRequestDto = z.strictObject({
  document: LegalDocumentDto,
  version: z.number().int().positive(),
});

/** Where the research question is answered from, which its counters tell apart. */
export const ConsentMomentDto = z.enum(['first-access', 'app-open', 'reminder', 'settings']);

/**
 * POST /research-consent: an adult continues from the research question with its checkboxes as
 * they are, in the version of each text the app showed.
 */
export const AnswerResearchQuestionRequestDto = z.strictObject({
  research: z.boolean(),
  commercialLicence: z.boolean(),
  /** The consents the checkboxes showed as given: only what the person changed counts. */
  shownAsGiven: z.array(DatasetConsentDto),
  shown: DatasetConsentVersionsDto,
  moment: ConsentMomentDto,
  language: LanguageDto,
  /** Whether the browser tells the page it sends Global Privacy Control. */
  globalPrivacyControl: z.boolean(),
});

export type DatasetConsentDto = z.infer<typeof DatasetConsentDto>;
export type ResearchStatusDto = z.infer<typeof ResearchStatusDto>;
export type ConsentMomentDto = z.infer<typeof ConsentMomentDto>;
export type AnswerResearchQuestionRequestDto = z.infer<typeof AnswerResearchQuestionRequestDto>;
export type RegionDto = z.infer<typeof RegionDto>;
export type LegalDocumentDto = z.infer<typeof LegalDocumentDto>;
export type FirstAccessResponseDto = z.infer<typeof FirstAccessResponseDto>;
export type DeclareAgeRequestDto = z.infer<typeof DeclareAgeRequestDto>;
export type AcceptDocumentRequestDto = z.infer<typeof AcceptDocumentRequestDto>;
