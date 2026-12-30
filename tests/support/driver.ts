import type { ConsentCount } from '@thelever-app/consent';
import type { ResearchEvent } from '@thelever-app/research';
import type { AnalyticsFact } from '@thelever-app/analytics/published';
import type { MinimumAge } from '@thelever-app/dilemmas';
import type {
  Ambience,
  AmbienceOrCustom,
  Category,
  ContentAge,
  ContentCompromising,
  DilemmaLanguage,
  DilemmaOrigin,
  DilemmaType,
  GameStage,
  ReportReason,
  RoomVariant,
  RoundContent,
  Scale,
} from '@thelever-app/game';

export type {
  Ambience,
  AmbienceOrCustom,
  ContentAge,
  ContentCompromising,
  DilemmaLanguage,
  ReportReason,
  RoundContent,
};

/** What the host chooses on the screen to create a room; the driver picks test data for the rest. */
/** The steps of an answer as the screen shows them: «Tu voto» and «Tu predicción». */
/** The avatar a member of a league changes to, as `PlayerView` writes avatars. */
export const NEW_LEAGUE_AVATAR = 'face-07/hair-49/coral';

export interface AnswerStepsView {
  readonly steps: readonly ('vote' | 'prediction')[];
  readonly current: 'vote' | 'prediction';
  readonly done: readonly ('vote' | 'prediction')[];
}

export interface RoomChoices {
  /** The ambience the room is created with; Classic unless the scenario says. */
  readonly ambience?: Ambience;
  /** The language of the device, which the room takes for its dilemmas. */
  readonly deviceLanguage?: DilemmaLanguage;
}

/** What the open settings of the lobby show, before the host saves them. */
export interface OpenSettingsView {
  /** The ambience the settings name, or custom. */
  readonly ambience: AmbienceOrCustom;
  readonly variant: RoomVariant;
  readonly adultsOnly: boolean;
  readonly compromisingDilemmas: boolean;
}

/** Which parts of the content of a random round the host can set. */
export interface ContentChoices {
  readonly age: boolean;
  readonly compromising: boolean;
}

/**
 * Why something for adults or compromising is off: a player under 18, someone under 18 in the
 * room, or a room that is not anonymous.
 */
export type OffReason = 'only-adults' | 'minor-in-room' | 'only-anonymous';

/**
 * An ambience as a screen offers it, by its tone and the switch «Sin filtros»: with its
 * description and example, or off and why.
 */
export interface AmbienceOption {
  readonly ambience: Ambience;
  /** Whether it shows a line that describes it and an example dilemma. */
  readonly described: boolean;
  readonly offBecause: OffReason | null;
  /** The fewest players to start its badge says. */
  readonly minimumPlayers: number;
  /** Whether it carries the mark of an anonymous room. */
  readonly markedAnonymous: boolean;
  /** Whether it carries the badge «+18». */
  readonly markedAdultsOnly: boolean;
}

/** The card «Ambiente» of the settings: the ambience it names, or custom, and its badges. */
export interface AmbienceCardView {
  readonly ambience: AmbienceOrCustom;
  readonly minimumPlayers: number;
  readonly markedAnonymous: boolean;
}

/** A round of the lobby: whether it is unfolded, and what its summary line says. */
export interface LobbyRoundView {
  /** The number the line shows. */
  readonly number: number;
  readonly unfolded: boolean;
  /** Where its dilemma comes from, as the line names it; undefined if it names none. */
  readonly origin: DilemmaOrigin | undefined;
  /** What the line says of its dilemma: its categories and content, the dilemma or who chooses it. */
  readonly content: string;
}

/** A switch of the settings: whether it is on, and whether it is off for the host and why. */
export interface SwitchView {
  readonly on: boolean;
  readonly offBecause: OffReason | null;
}

/** A dilemma the search shows, with the marks it carries. */
export interface MarkedDilemma {
  readonly dilemmaId: string;
  readonly markedAdultsOnly: boolean;
  readonly markedCompromising: boolean;
}

/** The configuration of the room apart from its rounds, as a player of the lobby sees it. */
export interface SettingsView {
  readonly variant: RoomVariant;
  readonly adultsOnly: boolean;
  readonly compromisingDilemmas: boolean;
  readonly timePerDilemmaSeconds: number;
  readonly newDilemmas: boolean;
}

/** A round as a player sets it in the lobby, by where its dilemma comes from. */
export type RoundSetting =
  /** A dilemma of those categories at random, of any content unless given; null, of every one. */
  | {
      readonly origin: 'random';
      readonly categories: readonly Category[] | null;
      readonly content?: RoundContent;
    }
  /** One of the catalog or of the player's own; with a dilemma, the player also puts it. */
  | { readonly origin: 'specific'; readonly dilemmaId?: string }
  /** One a player creates for it. */
  | { readonly origin: 'new' };

/**
 * A round as a player of the lobby sees it. Of a specific or a new round, who put its dilemma (the
 * player, another one or nobody yet) and the dilemma only if the player put it.
 */
export type RoundView =
  | {
      readonly origin: 'random';
      readonly categories: readonly Category[] | null;
      readonly content: RoundContent;
    }
  | {
      readonly origin: 'specific' | 'new';
      readonly putBy: 'you' | 'another' | null;
      readonly dilemmaId: string | null;
    };

/**
 * What a dilemma a scenario writes is like, which the automatic filter of the tests answers to: the
 * test data writes each one with a word the filter of the tests is scripted with.
 */
export type DilemmaTrait =
  | 'doubtful'
  | 'offensive content'
  | 'other'
  | 'mentions a real person'
  | 'gives instructions about an eating disorder'
  | 'promotes suicide'
  | 'promotes self-harm'
  | 'contains pornography'
  | 'sexual content aimed at the gap'
  | 'humiliation aimed at the gap'
  | 'targeted violence aimed at the gap'
  | 'adults only'
  | 'compromising'
  | 'loyalty'
  | 'spelling mistakes';

/** What a player writes in the form of a dilemma; the driver writes test data for the rest. */
export interface DilemmaDraft {
  /** Its question, which tells it apart; test data unless given. */
  readonly question?: string;
  /** How many options it has: 2 unless given. */
  readonly options?: number;
  /** Whether the question has the gap "someone in the group". */
  readonly withTheGap?: boolean;
  /** What it is like, which the automatic filter answers to; approved for everyone without any. */
  readonly traits?: readonly DilemmaTrait[];
}

/** Why a dilemma was not approved, as its creator reads it. */
export interface StatementOfReasonsView {
  /** The rule applied, as the automatic filter or the team names it. */
  readonly rule: string;
  readonly facts: string;
  /** Whether the automatic filter decided it, or a person of the curation team. */
  readonly decidedBy: 'automatic' | 'person';
  /** Whether it says how to appeal. */
  readonly howToAppeal: boolean;
}

/** The preview of a dilemma a player wrote, before they save it. */
export interface DilemmaPreviewView {
  readonly question: string;
  readonly options: readonly string[];
  /** What the automatic filter said of it, which it went through to show the preview. */
  readonly verdict: 'approved' | 'doubtful' | 'rejected';
  /** How the app classified it. */
  readonly category: Category;
  readonly tags: readonly string[];
  readonly language: DilemmaLanguage;
  readonly minimumAge: 16 | 18;
  readonly compromising: boolean;
  /** Whether the player can change any part of the classification. */
  readonly classificationEditable: boolean;
  /** The rooms it says the dilemma is only played in. */
  readonly onlyInRooms: readonly (
    'with adults-only dilemmas' | 'that accept compromising dilemmas'
  )[];
  /** Whether it says the player cannot create adults-only dilemmas yet. */
  readonly adultsOnlyForAMinor: boolean;
  /** Whether it offers to use the gap "someone in the group" instead of a real person. */
  readonly offersTheGap: boolean;
  /** Whether it warns about the licence of publishing in the catalog. */
  readonly licenceWarning: boolean;
  /** Why the filter did not approve it; none when it did. */
  readonly reasons: StatementOfReasonsView | null;
  /** Whether it shows the dilemma with its spelling corrected, and says so. */
  readonly spellingCorrected: boolean;
}

/** What the preview of a dilemma says besides the dilemma itself. */
export interface PreviewNotesView {
  /** Whether it shows the question and the options as written, as the game shows them. */
  readonly asThePlayersSee: boolean;
  /** Whether it says each player reads it in their language. */
  readonly eachInTheirLanguage: boolean;
  /** Whether it says the group sees it is theirs at the reveal, but in anonymous rooms. */
  readonly theirsAtTheRevealButAnonymous: boolean;
}

/** A part of the classification of a dilemma. */
export type ClassificationPart = 'category' | 'age' | 'compromising';

/** What saving a dilemma from its preview came to. */
/**
 * Why the app did not review what the player wrote: they reached the daily limit, or the automatic
 * filter is unavailable. The form says so and keeps what they wrote.
 */
export interface DilemmaNotReviewedView {
  readonly notReviewed: 'daily limit' | 'filter unavailable';
  /** Whether the form still has what the player wrote. */
  readonly keepsWhatWasWritten: boolean;
}

export type SaveDilemmaOutcome =
  | {
      readonly saved: true;
      readonly dilemmaId: string;
      /** Whether it can be played, waits for the curation team or, public, is back in the exploration. */
      readonly status: 'approved' | 'in-review' | 'in-exploration';
      /** Whether its changes wait in review while games play the version before them. */
      readonly changesInReview: boolean;
    }
  | {
      readonly saved: false;
      /** Why the filter rejected it; none when nothing was saved for another reason. */
      readonly reasons: StatementOfReasonsView | null;
      /** Whether the player was told they cannot create adults-only dilemmas yet. */
      readonly adultsOnlyForAMinor: boolean;
      /** Why the app did not review it, if that is why it was not saved. */
      readonly notReviewed: DilemmaNotReviewedView | null;
    };

/** What the sheet to publish a dilemma in the catalog says before the player confirms. */
export interface PublishWarningView {
  /** That TheLever gets a non-exclusive licence to use its text in the game. */
  readonly licenceInTheGame: boolean;
  /** That it may publish it in the future under CC BY 4.0. */
  readonly openLicence: boolean;
  /** That a version published that way cannot be withdrawn, even without the dilemma or the account. */
  readonly cannotBeWithdrawn: boolean;
}

/** What publishing a private dilemma in the catalog came to. */
export type PublishOutcome =
  | { readonly published: 'in-exploration' | 'in-review' }
  | {
      readonly published: null;
      /** Why the automatic filter rejected it; it stays private. */
      readonly reasons: StatementOfReasonsView;
    };

/** What the player is told before the changes of a public dilemma are saved. */
export interface PublicChangesWarningView {
  /** That the new version leaves the catalog and goes back to the exploration. */
  readonly backToTheExploration: boolean;
  /** That it starts with no likes. */
  readonly startsWithNoLikes: boolean;
}

/** How a player sees each of their dilemmas. */
export type MyDilemmaStatusView =
  | 'rejected'
  | 'publication-rejected'
  | 'in-review'
  | 'publication-in-review'
  | 'private'
  | 'in-exploration'
  | 'in-catalog'
  | 'out-of-exploration'
  | 'hidden-by-reports'
  | 'withdrawn';

/** A dilemma of the player, as their list of dilemmas shows it. */
export interface MyDilemmaView {
  readonly dilemmaId: string;
  readonly question: string;
  readonly status: MyDilemmaStatusView;
  readonly changesInReview: boolean;
  /** Whether it is about someone in the group. */
  readonly hasGap: boolean;
  /** The tab of their dilemmas it is in. */
  readonly visibility: 'private' | 'public';
}

/** What `player` searches among their dilemmas: in their text and their tags, and in a category. */
export interface MyDilemmasSearch {
  readonly text?: string;
  readonly category?: Category;
}

/** How a public dilemma is doing in a language, as its creator or the catalog shows it. */
export interface HowItIsDoingView {
  readonly games: number;
  readonly answers: number;
  readonly likes: number;
  /** The reactions it got most, the most first. */
  readonly topReactions: readonly string[];
}

/** The tabs of their dilemmas: whether each one is flagged as needing their review. */
export interface MyDilemmaTabsView {
  readonly private: boolean;
  readonly public: boolean;
}

/** The block of dilemmas of the home, as `player` sees it. */
export interface HomeDilemmasView {
  /** The row of their dilemmas: how many it says and whether it is flagged; none without dilemmas. */
  readonly mine: { readonly count: number; readonly needsYourReview: boolean } | null;
  /** Whether it shows the row to create a dilemma. */
  readonly create: boolean;
}

/** The kinds of facts the product analytics keeps. */
export type AnalyticsEventKind = AnalyticsFact['kind'];

/** A dilemma of the catalog, as a row of the catalog shows it and the room server sent it. */
export interface CatalogRowView {
  readonly dilemmaId: string;
  readonly text: string;
  readonly category: Category;
  readonly tags: readonly string[];
  readonly minimumAge: 16 | 18;
  readonly compromising: boolean;
  /** Marked as their own. */
  readonly own: boolean;
  /** Whether the row offers «Buen dilema». */
  readonly likeable: boolean;
}

/** What `player` searches in the catalog, in the text and the tags, with which filters and in which order. */
export interface CatalogSearch {
  /** `best`, as the catalog opens, unless they switch it. */
  readonly order?: 'best' | 'newest';
  readonly text?: string;
  readonly filters?: CatalogFilters;
}

/** The filters of the catalog `player` sets; a dilemma has to match every one. */
export interface CatalogFilters {
  readonly tone?: 'classic' | 'spicy';
  readonly compromising?: 'excluded' | 'only';
  /** Only the dilemmas their device does not know they played. */
  readonly unplayed?: boolean;
  /** Any of them. */
  readonly categories?: readonly Category[];
}

/** The catalog as `player` has it on screen. */
export interface CatalogOnScreen {
  readonly rows: readonly CatalogRowView[];
  /** The filters over the list: each category by its id, any other as `other`. */
  readonly filters: readonly (Category | 'other')[];
  /** Whether the empty list offers to remove the filters. */
  readonly offersToRemoveTheFilters: boolean;
  /** Whether the empty list suggests another word or tag. */
  readonly suggestsAnotherSearch: boolean;
}

/** The filters of the catalog as the sheet `player` opened offers them. */
export interface CatalogFiltersView {
  readonly offersTheTone: boolean;
  /** How many dilemmas the way on says there are to see. */
  readonly dilemmasToSee: number;
  /** How many match, as the room server answered. */
  readonly matching: number;
}

/** A dilemma of the catalog, as its detail shows it. */
export interface CatalogDilemmaView extends HowItIsDoingView {
  /** Whether it shows how people voted it. */
  readonly showsTheVotes: boolean;
  /** Whether it shows the nickname of who created it. */
  readonly showsTheCreator: boolean;
  /** Whether it offers to vote it alone. */
  readonly canVoteAlone: boolean;
  /** Where its link to the web form of illegal content leads; none without one. */
  readonly illegalContentForm: string | undefined;
}

/** The room a player created from the form a dilemma opened, as they see it in the lobby. */
export interface RoomOfTheFirstDilemmaView {
  readonly variant: RoomVariant;
  readonly compromisingDilemmas: boolean;
  /** The dilemma round 1 plays; none unless it is a specific one. */
  readonly firstDilemma: string | undefined;
}

/** A dilemma of the player, as they open it from their dilemmas. */
export interface MyDilemmaDetailView extends MyDilemmaView {
  readonly version: number;
  readonly options: readonly string[];
  readonly category: Category;
  readonly tags: readonly string[];
  readonly language: DilemmaLanguage;
  readonly minimumAge: 16 | 18;
  readonly compromising: boolean;
  /** Why the curation team rejected it, did not publish it or withdrew it; none otherwise. */
  readonly rejection: StatementOfReasonsView | null;
  /** Whether its page lets the player publish it in the catalog. */
  readonly publishable: boolean;
  readonly games: number;
  readonly answers: number;
  /** The reactions it got most, the most first. */
  readonly topReactions: readonly string[];
  /** The share of each option of the current version; none while it is hidden. */
  readonly voteSplit: readonly number[] | null;
  /** Whether it shows how the votes of each language split. */
  readonly voteSplitByLanguage: boolean;
  /** How a public dilemma is doing in each language it is played in; none for a private one. */
  readonly byLanguage:
    readonly (HowItIsDoingView & { readonly language: DilemmaLanguage })[] | null;
  /** Whether its page offers to play it live and to send it to a group. */
  readonly playable: boolean;
}

/** A version of a dilemma in a language, as Dilemmas keeps it. */
export interface DilemmaTranslationView {
  readonly dilemmaId: string;
  readonly language: DilemmaLanguage;
  readonly version: number;
  /** Whether it is marked as an automatic translation. */
  readonly automatic: boolean;
  /** The dilemma it translates. */
  readonly translationOf: string;
  readonly text: string;
  readonly status:
    | 'approved'
    | 'in-review'
    | 'in-exploration'
    | 'in-catalog'
    | 'rejected'
    | 'hidden-by-reports'
    | 'withdrawn';
}

/** What a player sees of a room before entering it. */
export interface RoomPreview {
  readonly host: string;
  /** The ambience whose configuration the room has, or custom. */
  readonly ambience: AmbienceOrCustom;
  readonly variant: RoomVariant;
  readonly adultsOnly: boolean;
  readonly compromisingDilemmas: boolean;
  readonly playerCount: number;
  /** The avatars of who is inside, in the order they came in, as `PlayerView` writes them. */
  readonly avatars: readonly string[];
  /** The fewest players to start the badge next to the ambience says. */
  readonly minimumPlayers: number;
}

/** A player of the room as another one sees them in the lobby. */
export interface PlayerView {
  readonly nickname: string;
  /** Face, hair and colour, as one text: two players with the same one would look the same. */
  readonly avatar: string;
}

/** What the game copied from the room when it started. */
export interface GameSettingsView {
  /** The ambience whose configuration the room had when the game started, or custom. */
  readonly ambience: AmbienceOrCustom;
  readonly variant: RoomVariant;
  readonly dilemmaLanguage: DilemmaLanguage;
  readonly timePerDilemmaSeconds: number;
}

/** Test data the driver loaded: what a dilemma is, to check what a game or a search returns. */
export interface CatalogEntry {
  readonly text: string;
  readonly minimumAge: MinimumAge;
  readonly category: Category;
  readonly status: 'in-catalog' | 'in-exploration';
  readonly type: DilemmaType;
  readonly scale: Scale;
  /** Whether its text or an option has the gap "someone in the group". */
  readonly hasGap: boolean;
  /** Whether an honest answer can show a player up before someone in the room. */
  readonly compromising: boolean;
}

/** The share of an option in a distribution prediction, by the text of the option. */
export interface PredictedShareView {
  readonly option: string;
  readonly share: number;
}

/** What the game keeps of the answer of a player to a dilemma. */
export interface RecordedAnswer {
  /** The text of the option voted, as the test data writes it; null for the person in the gap. */
  readonly vote: string | null;
  /** By the name the scenario gives each predicted player, with the text of the option. */
  readonly votePredictions: readonly { readonly player: string; readonly vote: string }[];
  /** The texts of the options in the order the voter saw them. */
  readonly optionOrder: readonly string[];
  readonly responseTimeSeconds: number | null;
  /** In an anonymous room, the share of each option, in the order the voter saw them; null in a nominal one. */
  readonly distributionPrediction: readonly PredictedShareView[] | null;
  readonly researchConsent: boolean;
  readonly commercialLicenceConsent: boolean;
  readonly underEighteen: boolean;
}

/** What a player declared and consented to, which the seal of their answers records. */
export interface Declaration {
  readonly underEighteen: boolean;
  readonly researchConsent: boolean;
}

/** An issue of the moderation repository, as the team sees it there. */
export interface ModerationIssueView {
  readonly title: string;
  readonly body: string;
  readonly comments: readonly string[];
  readonly labels: readonly string[];
}

/** What a person writes in the web form of illegal content. */
export interface IllegalContentNoticeForm {
  /** The link to that dilemma of the catalog; something that names no dilemma without one. */
  readonly dilemmaId?: string;
  readonly name?: string;
  readonly email?: string;
}

/** A moderation notice, as the screen of its player shows it. */
export interface ModerationNoticeView {
  /** About a report the player made, or about their nickname. */
  readonly about: 'report' | 'nickname';
  readonly outcome: 'withdrawn' | 'kept';
  /** The section of the terms of use it names. */
  readonly rule: string | undefined;
  /** Whether it says that a person decided it. */
  readonly byAPerson: boolean;
  /** Whether it says how to appeal. */
  readonly howToAppeal: boolean;
  /** The facts it gives, for a nickname. */
  readonly facts: string | undefined;
}

/** The dilemma a player reported, as the issue of the team should show it. */
export interface ReportedDilemma {
  readonly dilemmaId: string;
  readonly text: string;
}

/** An email the app sent, as its inbox shows it. */
export interface EmailView {
  readonly subject: string;
  readonly text: string;
}

export type InvitationMethod = 'invitation link' | 'code' | 'QR';

/** Why a player could not get into a room. */
export type JoinRefusal = 'room-does-not-exist' | 'room-full' | 'expelled' | 'adults-only';

/**
 * What a scenario can do and observe, in the words of the ubiquitous language.
 * Step definitions only talk to this interface; each profile plugs in its own implementation.
 *
 * Players are named by the scenario. A nickname that two players share is told apart by the name
 * the scenario gives each of them (`player`) and the nickname they confirm (`nickname`).
 */
/** How a step wants a player to answer the dilemma of the round; the driver fills in the rest. */
export interface AnswerPlan {
  /** The text of the option; the first one of the dilemma unless it says. */
  readonly vote?: string;
  /** False makes no vote prediction, which leaves the answer incomplete in a nominal room. */
  readonly votePredictions?: boolean;
  /** In an anonymous room, the share of each option; the even split unless it says. */
  readonly distribution?: readonly PredictedShareView[];
  /** In an anonymous room, false leaves the prediction without Ready. */
  readonly ready?: boolean;
  /** In a nominal room, the vote predictions, by name and text; the first option for everyone unless it says. */
  readonly predictions?: readonly { readonly player: string; readonly vote: string }[];
  /**
   * How many seconds after the round starts the player answers, at the earliest; who takes fewer
   * answers before the others. Without it, they answer at once, in their turn.
   */
  readonly afterSeconds?: number;
}

/** What a player sees of their distribution prediction on the dilemma of the round. */
export interface DistributionPredictionView {
  /** The share of each option, in the order the player sees the options. */
  readonly shares: readonly number[];
  /** The position (from 0), in that order, of the option marked as their vote. */
  readonly vote: number;
}

/** A player in the ranking, by the name the scenario gives them. */
export interface RankedView {
  readonly player: string;
  /** From 1, shared on a tie. */
  readonly position: number;
  readonly points: number;
  readonly mentalist: boolean;
  /** The names of the titles they won, as the badges next to them say, El Mentalista too. */
  readonly titles: readonly string[];
}

/** What a player sees at the end of the game. */
export interface EndOfTheGameView {
  /** The ranking of the game, as at the end of its results. */
  readonly ranking: readonly RankedView[];
  /** Every title of the game with who won it. */
  readonly titles: readonly TitleView[];
}

/** An invitation to support TheLever with a donation, on the start or at the end of the game. */
export interface SupportInvitationView {
  /** Whether it takes to the donation page of TheLever. */
  readonly takesToTheDonationPage: boolean;
}

/** The line of the end of the game that invites to support TheLever. */
export interface SupportLineView extends SupportInvitationView {
  /** Whether it covers any of the main actions: the rematch or sharing the card. */
  readonly coversTheMainActions: boolean;
}

/** The screen of the results a player is on. */
export type ResultsScreenView =
  | {
      readonly kind: 'title';
      /** Its name, as the game shows it. */
      readonly title: string;
      /** Each winner, or pair of Almas gemelas, by the names the scenario gives them. */
      readonly winners: readonly (readonly string[])[];
      /** Whether each winner is shown with their avatar and the fact that earned it. */
      readonly withAvatarsAndFacts: boolean;
      /** The fact of each winner: what it counts and, if it names one, the position of its dilemma (from 1). */
      readonly facts: readonly { readonly count: number; readonly dilemma: number | null }[];
      readonly runnersUp: readonly (readonly string[])[];
    }
  | { readonly kind: 'known-best'; readonly by: readonly string[] }
  /** In an anonymous room, the dilemma that divided the group the most, or united it, with its distribution. */
  | { readonly kind: 'group'; readonly which: 'divided' | 'united'; readonly dilemma: number }
  | { readonly kind: 'ranking' }
  /** The ranking, before everyone has reached it: who is still missing, by the names the scenario gives them. */
  | { readonly kind: 'ranking-wait'; readonly missing: readonly string[] };

/** A title of the game and who won it, by the names the scenario gives them. */
export interface TitleView {
  readonly title: string;
  readonly winners: readonly (readonly string[])[];
}

/** What a player sees of the reactions in the reveal of the round. */
export interface ReactionsView {
  /** Each emoji the dilemma got, who reacted with it (none in an anonymous room) and how many. */
  readonly dilemma: readonly {
    readonly emoji: string;
    readonly by: readonly string[];
    readonly count: number;
  }[];
  readonly votes: readonly {
    readonly by: string;
    readonly about: string;
    readonly emoji: string;
  }[];
}

/** What the game keeps of a reaction, with its seal. */
export interface RecordedReaction {
  readonly by: string;
  /** Whose vote it is a reaction to; null for the dilemma. */
  readonly about: string | null;
  /** The dilemma, by its position (from 1). */
  readonly position: number;
  readonly emoji: string;
  readonly researchConsent: boolean;
  readonly commercialLicenceConsent: boolean;
  readonly underEighteen: boolean;
}

/** What is kept of a like, with its seal. */
export interface RecordedLike {
  readonly researchConsent: boolean;
  readonly commercialLicenceConsent: boolean;
  readonly underEighteen: boolean;
}

/** The card a player has open to share. */
export interface CardView {
  /** Its big line: the place, or how many dilemmas the group played. */
  readonly headline: string;
  /** The names of the titles on it. */
  readonly titles: readonly string[];
  /** Whose avatars are on it, by the names the scenario gives them. */
  readonly avatarsOf: readonly string[];
  /** Whose nicknames are on it, by the names the scenario gives them. */
  readonly nicknamesOf: readonly string[];
  /** The dilemma on it as the one that divided the group the most, by its position (from 1). */
  readonly mostDivisive: number | null;
}

/** What a player sees of the reveal of a dilemma, by the names the scenario gives the players. */
export interface RevealView {
  /** The position (from 1) of the dilemma. */
  readonly position: number;
  /** How many chose each option, by its text; null when too few voted to show it. */
  readonly distribution: readonly { readonly option: string; readonly count: number }[] | null;
  readonly tooFewVotes: boolean;
  readonly didNotVoteCount: number;
  /** What each player voted, null for who did not vote; empty in an anonymous room. */
  readonly votes: readonly { readonly player: string; readonly vote: string | null }[];
  /** Whether each vote prediction was right. */
  readonly votePredictions: readonly {
    readonly player: string;
    readonly about: string;
    readonly right: boolean;
  }[];
  readonly personInTheGap: string | null;
  /** In a nominal room, how many of the votes they predict the person in the gap guessed. */
  readonly personInTheGapHits: { readonly right: number; readonly of: number } | null;
  readonly chosenBy: string | null;
  /**
   * Whether it says it is the private dilemma of a player: of who chose it, where the room shows
   * who chose it.
   */
  readonly privateDilemma: boolean;
  /** Whether it says it is a private dilemma of the player who sees it. */
  readonly yourPrivateDilemma: boolean;
  /** Whether it shows a total of points of anyone. */
  readonly showsPoints: boolean;
  /** In an anonymous room, the share the player predicted of each option. */
  readonly ownDistributionPrediction: readonly PredictedShareView[] | null;
  /** The points the player scored in the dilemma, which only they see. */
  readonly ownPoints: number | null;
}

/** The legal documents the first access asks for. */
export type LegalDocument = 'terms-of-use' | 'game-consent';

/**
 * Where the first access of a device is, as its screen shows it: the welcome, the year of birth
 * and the month, the stop under the minimum age or in a blocked country, the terms of use, the
 * game consent, the new terms, the cookie manager, and then the start of the app or the room of
 * the invitation it came from.
 */
export type FirstAccessScreen =
  | 'age'
  | 'month'
  | 'under-minimum-age'
  | 'blocked-country'
  | 'terms'
  | 'game-consent'
  | 'new-terms'
  | 'cookies'
  | 'research'
  | 'home'
  | 'join'
  | 'sent-game'
  | 'league';

/** The link to a game of the group the app is opened from: the invitation to a room, a sent game or a league. */
export type AppEntrance = 'invitation' | 'sent-game' | 'league';

/** What a player consents to about the dataset, each on its own. */
export type DatasetConsent = 'research' | 'commercial-licence';

/** The research question, as the screen of a player shows it. */
export interface ResearchQuestionView {
  /** The consents it shows, in their order. */
  readonly offered: readonly DatasetConsent[];
  /** The ones that are ticked. */
  readonly ticked: readonly DatasetConsent[];
  /** The ones it shows but does not let tick, saying why. */
  readonly unavailable: readonly DatasetConsent[];
  /**
   * Whether it is optional: it says so, and that the person plays the same whatever they answer
   * and nobody in the group sees it.
   */
  readonly optional: boolean;
}

/** The reminder of the research consent, as the end of a game shows it. */
export interface ResearchReminderView {
  /** Whether it is the only notice of that end: no offer to install, no way to sign in. */
  readonly onlyNotice: boolean;
}

/** A block of the settings, and a row of them, as the scenarios name them. */
export type SettingsBlock = 'account' | 'game' | 'my-games' | 'privacy' | 'about';
export type SettingsRow = 'your-data' | 'research';

/** Where the settings show «Research». */
export interface ResearchRowView {
  readonly block: SettingsBlock;
  /** The row right before it in its block, if it is one the scenarios name. */
  readonly after: SettingsRow | undefined;
}

/** The summary of the game consent, as the screen shows it before the person chooses to read everything. */
export interface ConsentSummaryView {
  /** The points it sums up, by their key, in their order. */
  readonly points: readonly string[];
  /** Whether the checkboxes are in sight without scrolling. */
  readonly checkboxesInSight: boolean;
}

/** A device a scenario of the first access brings in, by where it is and what its browser sends. */
export interface DeviceOptions {
  /** The country its address is in, by its ISO code. */
  readonly country: string;
  /** Whether its browser sends Global Privacy Control. */
  readonly globalPrivacyControl?: boolean;
}

export interface GameDriver {
  // The first access. Every player a scenario brings in has finished it as an adult, unless the
  // scenario gives them a device that has never used TheLever.

  /** A device of `user` that has never used TheLever. */
  newDevice(user: string, options: DeviceOptions): Promise<void>;
  /** `user` opens the app on their device, or the invitation link to the room of the scenario. */
  openApp(user: string, from?: AppEntrance): Promise<void>;
  /** `user` declares an age: the year of birth and, if asked, the month that makes it that age. */
  declareAge(user: string, age: number): Promise<void>;
  /** `user` chooses a year of birth and goes on, without the month. */
  chooseBirthYear(user: string, year: number): Promise<void>;
  /** `user` accepts the terms of use on the screen that asks for them. */
  acceptTerms(user: string): Promise<void>;
  /** `user` does not accept the terms of use. */
  declineTerms(user: string): Promise<void>;
  /** `user` gives the game consent, and goes on with what the screen asked for. */
  giveGameConsent(user: string): Promise<void>;
  /** `user` answers the cookie manager. */
  answerCookieConsent(user: string): Promise<void>;
  firstAccessScreenOf(user: string): Promise<FirstAccessScreen>;
  /** Whether a choice of the screen of `user` comes chosen: the year, the month or the game consent. */
  preselected(user: string, choice: 'year' | 'month' | 'game-consent'): Promise<boolean>;
  /** Whether the screen of `user` says a minimum age. */
  mentionsMinimumAge(user: string): Promise<boolean>;
  /** The full texts `user` can open from the screen they are on. */
  legalTextsOfferedTo(user: string): Promise<readonly ('terms' | 'privacy')[]>;
  /** Whether the game consent `user` sees says it has changed. */
  toldTheGameConsentChanged(user: string): Promise<boolean>;
  /** Whether `user` can reach anything of the app: creating a room or joining one. */
  canUseTheApp(user: string): Promise<boolean>;
  /** The version of the document the room server keeps as accepted by `user`, if any. */
  acceptedVersionOf(user: string, document: LegalDocument): Promise<number | undefined>;
  /** The version of the document published now. */
  currentVersionOf(document: LegalDocument): Promise<number>;
  /** `user` finishes the first access as an adult in the EEA, on the device they have. */
  finishFirstAccess(user: string): Promise<void>;
  /** `user` had accepted a version of the document that is no longer enough. */
  acceptedAnEarlierVersion(user: string, document: LegalDocument): Promise<void>;
  /** A new version of the document that must be accepted again is published. */
  publishVersionThatAsksAgain(document: LegalDocument): Promise<void>;
  /** What the app keeps of the first access of `user`, by its fields. Only in the application. */
  keptFirstAccessOf(user: string): Promise<Readonly<Record<string, unknown>>>;

  // The research question. Every player a scenario brings in answered it with nothing given and
  // saw its reminder, unless the scenario says otherwise.
  /**
   * `user` finishes the first access as an adult in the EEA without the research question, as who
   * finished it before the question was asked.
   */
  finishFirstAccessBeforeTheResearchQuestion(user: string): Promise<void>;
  /** `user` finished the first access in the EEA at `age`, under 18, and has turned 18 since. */
  cameOfAgeAfterTheFirstAccess(user: string, age: number): Promise<void>;
  /**
   * `user` answers the research question they have open, after the cookies, on the home, from the
   * reminder or in the settings: they leave ticked what they give and nothing else, and continue.
   * Withdrawing asks to confirm, and they do.
   */
  answerResearchQuestion(user: string, given: readonly DatasetConsent[]): Promise<void>;
  /** `user` sends the room server an answer no screen lets them give. Only in the application. */
  sendResearchAnswer(user: string, given: readonly DatasetConsent[]): Promise<void>;
  /** The research question `user` has open, if any. */
  researchQuestionSeenBy(user: string): Promise<ResearchQuestionView | undefined>;
  /** `user` ticks or unticks a consent of the research question they have open. Only on the device. */
  tickOnTheResearchQuestion(user: string, consent: DatasetConsent, ticked: boolean): Promise<void>;
  /**
   * `user` opens everything a consent of the research question implies: the points it tells, by
   * their key, in their order. Only on the device.
   */
  allAConsentImpliesReadBy(user: string, consent: DatasetConsent): Promise<readonly string[]>;
  /** The version of each dataset consent the room server keeps as given by `user`. */
  datasetConsentsOf(user: string): Promise<Readonly<Partial<Record<DatasetConsent, number>>>>;
  /** The version of each dataset consent published now. */
  currentDatasetConsentVersions(): Promise<Readonly<Record<DatasetConsent, number>>>;
  /** The research id of `user`, if they have one now. Only in the application. */
  researchIdOf(user: string): Promise<string | undefined>;
  /** `user` opens «Research» in the settings. */
  openResearchInTheSettings(user: string): Promise<void>;
  /** `user`, who withdrew the game consent, opens «Research» on the screen that asks for it again. */
  openResearchWhereTheGameConsentIsAsked(user: string): Promise<void>;
  /** A Given: `user` answered the research question before, giving `given` and nothing else. */
  gaveDatasetConsents(user: string, given: readonly DatasetConsent[]): Promise<void>;
  /** A Given: `user` is an adult the research question was never asked, nor reminded of. */
  adultNeverAskedTheResearchQuestion(user: string): Promise<void>;
  /** A Given: the end of an earlier game already showed `user` the reminder of the research consent. */
  alreadyRemindedOfTheResearchConsent(user: string): Promise<void>;
  /** The reminder of the research consent the end of the game shows `user`, if any. */
  researchReminderSeenBy(user: string): Promise<ResearchReminderView | undefined>;
  /** `user` opens the research question from its reminder at the end of the game. */
  openResearchReminder(user: string): Promise<void>;
  /** `user` closes the reminder of the research consent at the end of the game. */
  closeResearchReminder(user: string): Promise<void>;
  /** Where the settings `user` has open show «Research», if they do. Only on the device. */
  researchRowSeenBy(user: string): Promise<ResearchRowView | undefined>;
  /**
   * `user` opens «Your permissions» in the settings: what it lets them decide on, in its order.
   * Only on the device.
   */
  permissionsSeenBy(
    user: string,
  ): Promise<readonly ('game-consent' | 'product-analytics' | DatasetConsent)[]>;
  /** The summary of the game consent `user` is asked for. Only on the device. */
  consentSummaryShownTo(user: string): Promise<ConsentSummaryView>;
  /** `user` chooses to read everything of the game consent they are asked for. Only on the device. */
  readAllOfTheGameConsent(user: string): Promise<void>;
  /**
   * `user` taps the button of the game consent with a checkbox still to tick: whether the
   * checkboxes end in sight, and what the button says is missing. Only on the device.
   */
  tapTheGameConsentButton(
    user: string,
  ): Promise<{ readonly checkboxesInSight: boolean; readonly saysWhatIsMissing: boolean }>;

  // The first access on the device only (@screen).

  /** The points the game consent tells before its boxes, in order. */
  consentPointsShownTo(user: string): Promise<readonly string[]>;
  /** Whether the game consent says why it is asked apart. */
  toldWhyTheConsentIsApart(user: string): Promise<boolean>;
  /** `user` opens how TheLever is funded from the game consent; whether it shows. */
  openHowTheLeverIsFunded(user: string): Promise<boolean>;
  /** Whether the device of `user` keeps that its ads may be personalised. */
  personalisedAdsAllowedFor(user: string): Promise<boolean>;
  /** Whether `user` is told that Global Privacy Control rejects personalised ads. */
  toldAboutGlobalPrivacyControl(user: string): Promise<boolean>;
  /** The browser of `user` offers to install the app, which is not installed. */
  browserOffersToInstall(user: string): Promise<void>;
  /** `user` reaches the start of the app. */
  reachHome(user: string): Promise<void>;
  /** Whether the start offers `user` to install the app. */
  offeredToInstall(user: string): Promise<boolean>;
  /** `user` closes the offer to install the app. */
  closeInstallOffer(user: string): Promise<void>;
  /** Days pass on the device of `user`. */
  letDaysPassOnTheDevice(user: string, days: number): Promise<void>;
  /** `user` plays a game of one round with another player, to its end. */
  finishAGame(user: string): Promise<void>;
  /** The points the notice of an anonymous room tells `player` before the first dilemma. */
  anonymousNoticeShownTo(player: string): Promise<readonly string[]>;

  // The invitations to donate, on the device only (@screen).

  /** The first access of `user` says that age, and their device opens the app again to learn it. */
  declaredAgeOnTheDevice(user: string, age: number): Promise<void>;
  /** The draw of the end of the game on the device of `user` invites to donate, or not. */
  chanceInvitesToDonate(user: string, invites: boolean): Promise<void>;
  /** The line of the end of the game of `viewer` to support TheLever; none if it shows none. */
  supportLineSeenBy(viewer: string): Promise<SupportLineView | undefined>;
  /** The card of the start of `user` to support TheLever; none if it shows none. */
  supportCardSeenBy(user: string): Promise<SupportInvitationView | undefined>;
  /** `user` closes the card of the start to support TheLever. */
  closeSupportCard(user: string): Promise<void>;

  // The feedback (glossary, «Opinión»). Whether the device asks for it is only the device's (@screen).

  /** Whether the screen `user` is on, the end of a game or the daily result, asks them for feedback. */
  askedForFeedback(user: string): Promise<boolean>;
  /** `user` closes the feedback request with «Ahora no». */
  feedbackNotNow(user: string): Promise<void>;
  /**
   * The device of `user` asks them for feedback at the end of a game: on the screen, `user`
   * finishes games until it does; in the application, the device tells the room server it did.
   */
  askForFeedbackAtTheEndOfAGame(user: string): Promise<void>;
  /**
   * `user` gives that rating, those improvements and that comment if any, on the feedback request
   * they were asked.
   */
  giveFeedbackWhenAsked(user: string, feedback: GivenFeedbackView): Promise<void>;
  /**
   * `user` opens «Danos tu opinión» in Settings and gives that rating, those improvements and that
   * comment if any.
   */
  giveFeedbackFromSettings(user: string, feedback: GivenFeedbackView): Promise<void>;
  /**
   * The device of `user` sends the room server feedback as written, which no screen lets them do:
   * without a rating, with an improvement not of the list or with a comment too long. Only in the
   * application.
   */
  sendFeedback(user: string, feedback: SentFeedbackView): Promise<void>;
  /** The feedback the team keeps of `user`, oldest first. */
  feedbackKeptOf(user: string): Promise<readonly FeedbackView[]>;
  /** Where the product analytics counts that `user` was asked for feedback, oldest first. */
  feedbackOffersCountedOf(user: string): Promise<readonly FeedbackOfferMoment[]>;

  /** Prepares whatever the driver needs before a scenario. */
  start(): Promise<void>;
  /** Releases everything the driver opened during the scenario. */
  stop(): Promise<void>;

  // Lobby

  /** `host` opens the screen to create a room, which shows them a random avatar. */
  openRoomCreation(host: string): Promise<void>;
  /**
   * `host` creates a room from the home screen, with a nickname and an ambience, and the avatar the
   * screen shows them.
   */
  createRoom(host: string, choices?: RoomChoices): Promise<void>;
  /**
   * What `host` was asked on the single screen that created the room: their nickname and, if they
   * were still asked, where the group plays and the nature of the group.
   */
  askedOnCreation(host: string): Promise<readonly ('nickname' | 'place' | 'nature')[]>;
  isHost(player: string): Promise<boolean>;
  /** The code of the room, as `player` sees it in the lobby or, during the game, in its menu. */
  roomCodeSeenBy(player: string): Promise<string>;
  /** Whether the invitation link `player` can share, from the lobby or the game, takes whoever opens it to the room. */
  canShareInvitationLink(player: string): Promise<boolean>;
  /** Whether `player` can show full screen a QR that takes whoever scans it to the room. */
  canShowQrFullScreen(player: string): Promise<boolean>;

  /** The device of `player` last played with that nickname. Only on the device (@screen). */
  lastPlayedAs(player: string, nickname: string): Promise<void>;
  /** What the nickname field shows to `player` before they enter. Only on the device (@screen). */
  nicknameFieldSeenBy(player: string): Promise<string>;
  /** `player` opens the room with one of the ways of inviting and sees it before entering. */
  openInvitation(player: string, method: InvitationMethod): Promise<void>;
  /** `player` types a code on the join screen, without pressing any button. */
  typeRoomCode(player: string, code: string): Promise<void>;
  /** `player` presses the button to enter with the code they typed, and sees the room or why not. */
  enterTypedCode(player: string): Promise<void>;
  /** Whether `player` is still on the join screen, with no room opened by the code they typed. */
  isOnJoinCodeScreen(player: string): Promise<boolean>;
  roomPreviewSeenBy(player: string): Promise<RoomPreview | undefined>;
  /** `player` types a nickname on the screen to join, without confirming it. Only on the device (@screen). */
  typeNickname(player: string, nickname: string): Promise<void>;
  /**
   * The nickname of whoever `player` is told already has the nickname they typed, if anyone. Only
   * on the device (@screen): the screen warns, the room decides nothing until they join.
   */
  namesakeWarningSeenBy(player: string): Promise<string | undefined>;
  /** `player` confirms a nickname for the room they opened, and tries to enter with their avatar. */
  confirmNickname(player: string, nickname: string): Promise<void>;
  /** `player` opens the room by its code and enters with a nickname, their name unless given. */
  joinRoom(player: string, nickname?: string): Promise<void>;
  /** As `joinRoom`, but the player may be turned away: see `joinRefusalSeenBy`. */
  tryToJoinRoom(player: string): Promise<void>;
  joinRefusalSeenBy(player: string): Promise<JoinRefusal | undefined>;
  /** Whether `player`, expelled from that game, waits for the host to let them back in. */
  waitsToComeBack(player: string): Promise<boolean>;
  /** Whom `viewer` is asked whether to let back in, one request at a time; undefined if nobody. */
  requestToComeBackSeenBy(viewer: string): Promise<string | undefined>;
  /** `viewer`, who has the host role, lets `player` back in or not. */
  answerRequestToComeBack(viewer: string, player: string, letIn: boolean): Promise<void>;
  /** `player` stops waiting to come back. */
  cancelRequestToComeBack(player: string): Promise<void>;
  isInTheRoom(player: string): Promise<boolean>;
  /** Whether `player` is in the room while it has no game in progress. */
  isInTheLobby(player: string): Promise<boolean>;
  /** Who is in the room, as `viewer` sees it after the last change they were told about. */
  playersSeenBy(viewer: string): Promise<PlayerView[]>;
  /** The avatar `player` sees as theirs: on the screen to create or join a room, or in the room. */
  avatarSeenBy(player: string): Promise<string>;
  /**
   * `player` takes, on the screen they are on, another avatar that nobody in the room has; it
   * returns that avatar.
   */
  chooseAnotherAvatar(player: string): Promise<string>;
  /** `player` tries to take that avatar, as `PlayerView` writes it, on the screen they are on. */
  chooseAvatar(player: string, avatar: string): Promise<void>;
  /** Whether `player` is asked to choose another avatar, since someone with their nickname has it. */
  askedToChooseAnotherAvatar(player: string): Promise<boolean>;
  /**
   * In the lobby, `player` tries to change their nickname to that one, keeping their avatar; if
   * someone with that avatar goes by it, they are asked to choose another one.
   */
  changeNickname(player: string, nickname: string): Promise<void>;
  /** The nicknames whose avatar in the lobby `viewer` sees with the edit mark. Only on the device (@screen). */
  editMarksSeenBy(viewer: string): Promise<string[]>;
  /**
   * How many avatars each row of the players of the lobby has, as `viewer` sees it, and whether
   * each nickname is below its avatar. Only on the device (@screen).
   */
  lobbyGridSeenBy(
    viewer: string,
  ): Promise<{ readonly rows: readonly number[]; readonly nicknamesBelow: boolean }>;
  /** Whether the screen of `user` shows the logo and the name of TheLever. Only on the device (@screen). */
  brandShownTo(user: string): Promise<boolean>;

  settingsSeenBy(viewer: string): Promise<SettingsView>;
  changeSettings(host: string, changes: Partial<SettingsView>): Promise<void>;
  /** Whether `player` has any way to change the configuration. */
  canChangeSettings(player: string): Promise<boolean>;

  /**
   * The rounds of the room in the order the game plays them, as `viewer` sees them. Rounds are
   * named by their position, from 1, as people count them.
   */
  roundsSeenBy(viewer: string): Promise<RoundView[]>;
  /** `player` sets all the rounds at once in the lobby. */
  setRounds(player: string, rounds: readonly RoundSetting[]): Promise<void>;
  /** `player` changes that round in the lobby, and the others stay; whether the room took it. */
  tryToSetRound(player: string, round: number, setting: RoundSetting): Promise<boolean>;
  /** `player` adds a random round of every category at the end; whether the room took it. */
  tryToAddRound(player: string): Promise<boolean>;
  /** `player` removes that round; whether the room took it. */
  tryToRemoveRound(player: string, round: number): Promise<boolean>;
  /**
   * `player` puts that dilemma, of the catalog unless it is one of theirs, in that specific or new
   * round in the lobby; whether the round got it.
   */
  chooseRoundDilemma(
    player: string,
    round: number,
    dilemmaId: string,
    from?: 'catalog' | 'mine',
  ): Promise<boolean>;
  /** Whether `player` has any way to put, or change, the dilemma of that round. */
  canChooseRoundDilemma(player: string, round: number): Promise<boolean>;
  /** `player` takes out the dilemma they put in that round. */
  clearRoundDilemma(player: string, round: number): Promise<void>;
  /** Whether `player` has any way to take out the dilemma of that round, as who put it. */
  canClearRoundDilemma(player: string, round: number): Promise<boolean>;
  /**
   * `host` empties a round with the dilemma another player put; whether the room took it. Only the
   * host has the way to.
   */
  emptyRound(host: string, round: number): Promise<boolean>;
  /** The round `player` was told another player has just put the dilemma of; none if not told. */
  roundTakenToldTo(player: string): Promise<number | undefined>;
  /** Whether the settings of the room offer `host` any way to change the rounds. */
  settingsOfferRounds(host: string): Promise<boolean>;
  /**
   * From the form of a round of the lobby, `player` writes a dilemma, sees its preview and saves it;
   * an approved one is put in the round. What saving it came to.
   */
  createDilemmaForRound(
    player: string,
    round: number,
    draft?: DilemmaDraft,
  ): Promise<SaveDilemmaOutcome>;
  /** From the form of a round of the lobby, `player` writes a dilemma and opens its preview. */
  previewDilemmaForRound(
    player: string,
    round: number,
    draft?: DilemmaDraft,
  ): Promise<DilemmaPreviewView>;
  /**
   * The ids of the dilemmas of `player` the picker of a round offers to put, in the order it shows
   * them.
   */
  ownDilemmasToChoose(player: string): Promise<string[]>;
  /** Who `viewer` can tell chose the dilemma of a round of the players, from everything they see of the rounds. */
  choosersSeenBy(viewer: string): Promise<string[]>;
  /**
   * The minimum of players the lobby of `viewer` warns a dilemma about someone in the group of its
   * rounds needs; none without a warning.
   */
  gapWarningSeenBy(viewer: string): Promise<number | undefined>;
  /**
   * The device of `player` has played those dilemmas of the catalog. A player already in the room
   * enters it again, since the device says it on entering: that, only in the application.
   */
  playedOnTheirDevice(player: string, dilemmaIds: readonly string[]): Promise<void>;
  /** The ids of the dilemmas of the catalog that a search of `player` shows first, for what they typed. */
  searchDilemmas(player: string, text?: string): Promise<string[]>;
  /** The ids of each of the first `pages` pages of a search of `player`, asking for more after each one. */
  searchDilemmaPages(player: string, pages: number): Promise<string[][]>;
  catalogEntryOf(dilemmaId: string): CatalogEntry;

  expel(host: string, player: string): Promise<void>;
  /** Whether `host` has any way to expel `player`. */
  canExpel(host: string, player: string): Promise<boolean>;

  /** `host` starts the game. If the room has fewer players than it needs, the driver brings them in. */
  startGame(host: string): Promise<void>;
  /** `host` tries to start the game with the players in the room. */
  tryToStartGame(host: string): Promise<void>;
  /** The game in progress in the room, as `player` sees it; undefined in the lobby. */
  currentGameSeenBy(player: string): Promise<string | undefined>;
  /** The ids of the dilemmas of the game in progress, in the order every player gets them. */
  dilemmasOfTheGame(): Promise<string[]>;

  // Ambiences, compromising dilemmas and the content of the rounds.
  /** The ambiences the screen to create a room offers the player, in order. */
  ambiencesToCreateWith(player: string): Promise<AmbienceOption[]>;
  /** Whether one of them is chosen before the player chooses. */
  ambienceChosenBeforehand(player: string): Promise<boolean>;
  /** Whether the switch «Sin filtros» of the screen to create a room is on before the player touches it. */
  noFilterOnBeforehand(player: string): Promise<boolean>;
  /** Whether the room can be created with everything else filled in and no ambience. */
  canCreateRoomWithoutAmbience(player: string): Promise<boolean>;
  /** The ambience of the room the lobby says, or custom. */
  ambienceSeenBy(viewer: string): Promise<AmbienceOrCustom>;
  /**
   * In the settings of the lobby, which stay open, filled in with its configuration: the room
   * does not take it until the host saves.
   */
  chooseAmbience(host: string, ambience: Ambience): Promise<void>;
  /** The host chooses the ambience in the settings and saves them. */
  saveAmbience(host: string, ambience: Ambience): Promise<void>;
  /** `host` closes the settings they have open, without saving. */
  closeTheOpenSettings(host: string): Promise<void>;
  /** `host` turns on the anonymous reveal in the settings they have open, without saving. */
  markAnonymousOnTheOpenSettings(host: string): Promise<void>;
  /** What the settings `host` has open show; undefined if they are closed. */
  openSettingsSeenBy(host: string): Promise<OpenSettingsView | undefined>;
  /** The ambiences the settings of the lobby offer the host. */
  ambiencesInTheSettings(host: string): Promise<AmbienceOption[]>;
  adultsOnlySwitchSeenBy(host: string): Promise<SwitchView>;
  compromisingSwitchSeenBy(host: string): Promise<SwitchView>;
  /** Which parts of the content of that random round the host can set. */
  contentChoicesFor(host: string, round: number): Promise<ContentChoices>;
  /** What the search for the dilemma of that round shows, with its marks. */
  searchWithMarks(player: string, round: number): Promise<MarkedDilemma[]>;
  /** Whether the player is told the game includes compromising dilemmas, and can stay or leave. */
  warnedAboutCompromisingDilemmas(player: string): Promise<boolean>;
  leaveFromTheWarning(player: string): Promise<void>;
  /** Whether the search of the lobby tells the player it only shows dilemmas that suit the room. */
  onlySuitableDilemmasExplainedTo(player: string): Promise<boolean>;
  /** The rounds of the room the visitor created from a public page, as its host sees them. */
  roundsOfTheVisitorRoom(): Promise<RoundView[]>;
  /** The ambience the lobby of the room of the visitor says, or custom. */
  ambienceOfTheVisitorRoom(): Promise<AmbienceOrCustom>;
  settingsOfTheGame(): Promise<GameSettingsView>;
  /** The fewest players to start the settings of `host` show for each variant. */
  minimumPlayersOfTheVariantsSeenBy(
    host: string,
  ): Promise<Readonly<Record<'nominal' | 'anonymous', number>>>;
  /** `host` makes the room anonymous in the settings. */
  makeAnonymousInTheSettings(host: string): Promise<void>;
  /** The card «Ambiente» of the settings of `host`. */
  ambienceCardSeenBy(host: string): Promise<AmbienceCardView>;
  /** The fewest players to start the lobby of `viewer` shows next to the ambience. */
  minimumPlayersSeenBy(viewer: string): Promise<number>;
  /** Whether the line of each ambience to create a room with says what it adds to the one before. Only on screen. */
  ambiencesSayWhatTheyAdd(player: string): Promise<boolean>;

  // The ways to play, and who creates the room

  /** The ways to play the home screen offers `player`: now, in a room, or sending a game. */
  waysToPlaySeenBy(player: string): Promise<readonly WayToPlay[]>;
  /** From the screen to create a room, `player` chooses to join one with its code instead. */
  chooseToJoinWithACode(player: string): Promise<void>;
  /** `host` creates a room apart from the room of the scenario, and stays alone in it; its code. */
  createRoomOfTheirOwn(host: string): Promise<string>;
  /** Whether `player` is alone in the lobby of the room they created apart. */
  isAloneInTheirOwnRoom(player: string): Promise<boolean>;
  /** From the lobby of their own room, `player` enters the code of another room. */
  enterCodeFromTheLobby(player: string, code: string): Promise<void>;
  /** Whether the lobby of `viewer` offers to join another room. Only on screen. */
  offerToJoinAnotherRoomSeenBy(viewer: string): Promise<boolean>;

  // The rounds of the lobby, folded

  /** The rounds of the lobby as `viewer` sees them, folded or unfolded. Only on screen. */
  roundsOfTheLobbySeenBy(viewer: string): Promise<LobbyRoundView[]>;
  /** `player` taps the summary line of that round of the lobby. Only on screen. */
  toggleRoundInTheLobby(player: string, round: number): Promise<void>;

  /** How many new dilemmas the room server is configured to reserve in a game with that many random rounds. */
  newDilemmasSetForRandomRounds(count: number): number;

  // Rounds

  /**
   * The host starts the game and every player opens it. With a number of dilemmas, the game has
   * that many rounds: those a step set keep their setting, and the host makes the others specific
   * with dilemmas of the test data with the two usual options. With the rounds of the ambience, the
   * game plays those the room has as they are, so it keeps its ambience.
   */
  startDecisionPhase(
    dilemmaCount?: number,
    options?: { readonly roundsOfTheAmbience?: boolean },
  ): Promise<void>;
  /** Everything every other player received, of any kind and about anyone. */
  messagesReceivedByOthers(player: string): Promise<object[]>;
  /** The votes the driver cast for `player`, to look for them where they must not be. */
  votesCastBy(player: string): Promise<string[]>;

  /**
   * `player` answers the dilemma of the round in full: the vote given or the first option and, in a
   * nominal room, the first option for each vote prediction.
   */
  answer(player: string, plan?: AnswerPlan): Promise<void>;
  /** Whether `player` sees that the dilemma of the round is about them. */
  aboutThemSeenBy(player: string): Promise<boolean>;
  /** Whether `player` has any way to vote the dilemma of the round. */
  canVote(player: string): Promise<boolean>;
  /** `player` votes the dilemma of the round, with the option given or the first one. */
  vote(player: string, option?: string): Promise<void>;
  /** The id of the category `viewer` sees the dilemma of the round is of. */
  categorySeenBy(viewer: string): Promise<Category>;
  /** The steps of the answer `viewer` sees, the one they are on and those done. Only on screen. */
  answerStepsSeenBy(viewer: string): Promise<AnswerStepsView>;
  /** `player` changes the vote of the dilemma of the round to the option given or another one. */
  changeVote(player: string, option?: string): Promise<void>;
  /** Every vote the driver cast for `player` in the dilemma in that position (from 1), in order. */
  votesCastFor(player: string, position: number): Promise<string[]>;
  /** `player` uses the app in that language from now on, and reads the dilemmas in it. */
  usesTheAppIn(player: string, language: DilemmaLanguage): Promise<void>;
  /** The language the room plays its dilemmas in, which nobody sees. */
  languageOfTheRoom(): Promise<DilemmaLanguage>;
  /** Whether the settings of the lobby offer `host` a language for the dilemmas. */
  settingsOfferALanguage(host: string): Promise<boolean>;
  /** The text of the dilemma of that round of the lobby as `viewer` sees it; none without one. */
  roundTextSeenBy(viewer: string, round: number): Promise<string | undefined>;
  /** The language the answer of `player` to the dilemma in that position says they read it in. */
  languageReadBy(player: string, position: number): Promise<DilemmaLanguage | null>;
  /** The option of the dilemma in that position (from 1), as the room plays it, with that text in any case. */
  optionOfTheRoomCalled(position: number, text: string): Promise<string>;
  /** The vote that counts for `player` in the dilemma in that position (from 1), as the game keeps it. */
  voteRecordedFor(player: string, position: number): Promise<string | undefined>;
  /** Whether `player` could answer the dilemma of the round now. */
  canAnswer(player: string): Promise<boolean>;
  /** Whether the dilemma of the round counts as answered by `player`, as the game keeps it. */
  hasAnswered(player: string): Promise<boolean>;
  /** Whether `viewer` sees that `player` has answered the dilemma of the round; null if they cannot tell. */
  answeredSeenBy(viewer: string, player: string): Promise<boolean | null>;
  /** How many `viewer` sees have answered the dilemma of the round. */
  answeredCountSeenBy(viewer: string): Promise<number>;
  /** Whether anything a player receives tells who answered the dilemma of the round. */
  whoAnsweredIsSent(): Promise<boolean>;
  /** Whether `player` waits for the others: they answered and the dilemma is not revealed. */
  isWaiting(player: string): Promise<boolean>;
  /** The seconds `viewer` sees left for the dilemma of the round. */
  timeLeftSeenBy(viewer: string): Promise<number>;

  /** The connection of `player` closes, as when the network drops. */
  disconnect(player: string): Promise<void>;
  /** `player` opens a new connection from the same device. */
  reconnect(player: string): Promise<void>;
  /** As `reconnect`, but the room may not take the player back: says whether it did. */
  tryToReconnect(player: string): Promise<boolean>;
  /** The position (from 1) of the dilemma of the round `player` is on. */
  dilemmaShownTo(player: string): Promise<number>;
  /** Whether `viewer` sees `player` as connected, from what `viewer` received. */
  connectionSeenBy(viewer: string, player: string): Promise<boolean | undefined>;

  /** The text of the dilemma in that position (from 1) as `player` sees it, with the gap filled. */
  dilemmaTextSeenBy(player: string, position: number): Promise<string>;
  /** The texts of the options of the dilemma in that position as `player` sees them, in order. */
  optionsSeenBy(player: string, position: number): Promise<string[]>;
  /** Who takes the gap of each dilemma of the game that has it, by its position (from 1). */
  peopleInTheGap(): Promise<Map<number, string>>;
  /** The position (from 1) of the dilemma that `player` chose in the lobby. */
  positionChosenBy(player: string): Promise<number>;
  /** The text the game keeps of the dilemma in that position, with the gap unfilled. */
  textKeptFor(position: number): Promise<string>;
  answerRecordedFor(player: string, position: number): Promise<RecordedAnswer | undefined>;
  /** Positions (from 1) of the dilemmas `player` is recorded as "did not vote" for. */
  didNotVoteRecordedFor(player: string): Promise<number[]>;
  /** Everything every player received or can ask for about the game, of any kind. */
  everythingPlayersSee(): Promise<object[]>;
  /** Everything the players other than `player` received about the game, the states too. */
  everythingOthersReceived(player: string): Promise<object[]>;

  /** What `player` declared in the first access, before the game starts. Only in the application. */
  declare(player: string, declaration: Declaration): Promise<void>;
  /** Time passes for everyone. */
  letTimePass(seconds: number): Promise<void>;
  /** The scheduled job deletes the closed rooms, as it does every hour. Only in the application. */
  deleteClosedRooms(): Promise<void>;
  /** A Given: the next time the scheduled job tries to delete a room, it cannot. Only in the application. */
  theNextDeletionOfARoomFails(): Promise<void>;
  /**
   * Everything the scheduled job does every hour with what was played: it closes and deletes what
   * is due, takes it to the dataset and takes out who withdrew. Only in the application.
   */
  runTheHourlyJob(): Promise<void>;
  /** `user` plays a game to its end in a room of their own, which closes. Only in the application. */
  playAGameInARoomThatCloses(user: string): Promise<void>;
  /** Everything in the research dataset, in the order it entered. Only in the application. */
  dataset(): Promise<readonly ResearchEvent[]>;
  /** What stands for `user` outside the dataset: identifiers, nickname and avatar. Only in the application. */
  whatNames(user: string): Promise<readonly string[]>;
  /** The identifiers of the room and the sent game of the scenario. Only in the application. */
  whatOpensWhatWasPlayed(): Promise<readonly string[]>;
  /** Every answer the consent counters counted. Only in the application. */
  consentCounts(): Promise<readonly ConsentCount[]>;
  /** Whether anything of the room of the scenario or of its games is kept. Only in the application. */
  isGameDataKept(): Promise<boolean>;
  /** The time for the dilemma of the round runs out, and every device notices. */
  runOutRound(): Promise<void>;
  /** `player` reveals the dilemma of the round early. */
  revealEarly(player: string): Promise<void>;
  /** The players reveal the dilemma of the round early at the same time. */
  revealEarlyTogether(players: readonly string[]): Promise<void>;
  /** Whether `player` has a way to reveal the dilemma of a round early. */
  canRevealEarly(player: string): Promise<boolean>;
  /** Who `viewer` sees in the player strip of the reveal that revealed it early; null for nobody. */
  revealedEarlySeenBy(viewer: string): Promise<string | null>;
  /** What `viewer` sees of the reveal of the dilemma of the round; undefined in its decision phase. */
  revealSeenBy(viewer: string): Promise<RevealView | undefined>;
  /**
   * How each prediction of `viewer` about someone who voted went, as their reveal shows it next to
   * each vote; the reveal never shows them the predictions of anyone else.
   */
  ownPredictionsSeenBy(
    viewer: string,
  ): Promise<{ readonly about: string; readonly right: boolean }[]>;
  /**
   * `player` is ready to move on from the reveal of the round, or from the screen of the results
   * the group is on.
   */
  getReadyToMoveOn(player: string): Promise<void>;
  /** The players are ready to move on from the reveal of the round at the same time. */
  getReadyToMoveOnTogether(players: readonly string[]): Promise<void>;
  /** `player` moves everyone on from the reveal of the round, or from a screen of the results. */
  moveEveryoneOn(player: string): Promise<void>;
  /** `player`, not ready yet, taps the way on twice in a row. Only on screen. */
  doubleTapTheWayOn(player: string): Promise<void>;
  /** `player`, already ready, starts to move everyone on and lets go before time. Only on screen. */
  letGoTooSoonOfMovingEveryoneOn(player: string): Promise<void>;
  /** `player`, already ready, moves everyone on with the keyboard. Only on screen. */
  moveEveryoneOnWithTheKeyboard(player: string): Promise<void>;
  /** How many of the players `viewer` sees ready to move on, and of how many; null for none. */
  readyToMoveOnSeenBy(
    viewer: string,
  ): Promise<{ readonly ready: number; readonly of: number } | null>;
  /**
   * Who `viewer` sees moved everyone to the round or the screen of the results they are on; null
   * when nobody did.
   */
  movedOnSeenBy(viewer: string): Promise<string | null>;
  /** Whether the notice of who moved on leaves the dilemma uncovered on the screen of `viewer`. Only on screen. */
  moveOnNoticeCoversNothing(viewer: string): Promise<boolean>;
  /** Whether that notice goes away by itself. Only on screen. */
  moveOnNoticeDisappears(viewer: string): Promise<boolean>;
  /** Whether `player` has a way to see the reveal of a past round again. */
  canGoBack(player: string): Promise<boolean>;

  /** As `vote`, on a dilemma they have not voted; whether they could predict anything. */
  canMakePredictions(player: string): Promise<boolean>;
  predictVotes(
    player: string,
    predictions: readonly { readonly player: string; readonly vote: string }[],
  ): Promise<void>;
  /** The players whose vote `player` predicts in each dilemma, by name, as the room tells them. */
  playersToPredictBy(player: string): Promise<string[]>;
  /** Whether `viewer` may leave `player` without a prediction, as disconnected. */
  optionalToPredictFor(viewer: string, player: string): Promise<boolean>;

  // The distribution prediction, in an anonymous room

  /** Votes, if they had not, and leaves the prediction at those shares, without Ready. */
  predictDistribution(player: string, shares: readonly PredictedShareView[]): Promise<void>;
  /** Moves the option in that position (from 0), in the order the player sees them, to that share. */
  moveDistributionShare(player: string, option: number, share: number): Promise<void>;
  pressReady(player: string): Promise<void>;
  canPredictDistribution(player: string): Promise<boolean>;
  distributionPredictionSeenBy(player: string): Promise<DistributionPredictionView | undefined>;
  /** How many sliders the player moves to predict the distribution (@screen). */
  distributionSlidersSeenBy(player: string): Promise<number>;

  // Reactions and likes, in the reveal of the round

  /** `player` reacts in the reveal of the round to the vote of `to`, or to the dilemma for null. */
  react(player: string, to: string | null, emoji?: string): Promise<void>;
  reactionsSeenBy(viewer: string): Promise<ReactionsView>;
  /** `player` opens the sheet to react to the dilemma, and in it every emoji. Only on screen. */
  openAllEmojis(player: string): Promise<void>;
  /**
   * The categories `player` sees every emoji by, by the names of their tabs, and whether the
   * keyboard of the phone is open: a field to write in has the focus. Only on screen.
   */
  allEmojisSeenBy(
    player: string,
  ): Promise<{ readonly categories: readonly string[]; readonly keyboardOpen: boolean }>;
  /** Every reaction the game keeps. Only in the application, or in its database. */
  reactionsRecorded(): Promise<RecordedReaction[]>;
  /** `player` gives «Buen dilema» to the dilemma of the reveal of the round. */
  like(player: string): Promise<void>;
  /**
   * `player` takes back «Buen dilema»: from the reveal they are in, or, only below the application,
   * to the dilemma in that position (from 1) once its reveal is over.
   */
  unlike(player: string, position?: number): Promise<void>;
  /** The like of `player` to the dilemma in that position (from 1), as it is kept. */
  likeRecordedFor(player: string, position: number): Promise<RecordedLike | undefined>;
  /** How many likes the dilemma in that position (from 1) has, wherever they were given. */
  likesCountedFor(position: number): Promise<number>;
  /** `player` gave «Buen dilema» to the dilemma in that position (from 1) in a game before this one. */
  likedBefore(player: string, position: number): Promise<void>;
  /** The seconds the group spent on the reveal of the dilemma in that position (from 1), as kept. */
  timeSpentRecordedFor(position: number): Promise<number | null>;

  // The game results and the end

  /** The ranking, as the player sees it, once the rounds are over. */
  rankingSeenBy(viewer: string): Promise<readonly RankedView[] | undefined>;
  /** Whether the player sees who knows them best. */
  knownBestSeenBy(viewer: string): Promise<boolean>;
  /** The screen of the results the player is on; undefined out of the results. */
  resultsScreenSeenBy(viewer: string): Promise<ResultsScreenView | undefined>;
  /** The screen of the results the device of `viewer` shows, from 0, as its label counts it (@screen). */
  resultsScreenShownTo(viewer: string): Promise<number>;
  /** `player` goes on to the next screen of the results, on their device alone (@screen). */
  goForwardInTheResults(player: string): Promise<void>;
  /** From the strip, `player` goes straight to the ranking: before it opens, ready for it. */
  goToTheRanking(player: string): Promise<void>;
  /** From the strip, `user` goes straight to the first title of the game, on their device alone (@screen). */
  goToTheFirstTitle(user: string): Promise<void>;
  /** Whether the device of `user` shows the ranking of the results (@screen). */
  rankingShownTo(user: string): Promise<boolean>;
  /** From the end of a game or of a sent game, `user` goes back to its titles and ranking (@screen). */
  reviewTheResults(user: string): Promise<void>;
  /** Every title of the game with a winner, in the order they are shown. */
  titlesOfTheGame(): Promise<TitleView[]>;
  endOfTheGameSeenBy(viewer: string): Promise<EndOfTheGameView | undefined>;
  /** `player` starts the rematch from the end of the game. */
  startRematch(player: string): Promise<void>;
  /** The players start the rematch from the end of the game at the same time. */
  startRematchTogether(players: readonly string[]): Promise<void>;
  /**
   * From the end of the game, `player` goes on tomorrow: they send the group the game, and share its
   * link on the sheet that opens. It is then the sent game of the scenario.
   */
  goOnTomorrow(player: string): Promise<void>;
  /** The players go on tomorrow at the same time, and each one shares the link they get. */
  goOnTomorrowTogether(players: readonly string[]): Promise<void>;
  /** The game for tomorrow, as the end of the game shows `viewer` it has been sent; none if not. */
  gameForTomorrowSeenBy(viewer: string): Promise<GameForTomorrowView | undefined>;
  /** `player` shares the link of the game for tomorrow, already sent: whether it leads to it. */
  shareTheGameForTomorrow(player: string): Promise<boolean>;
  /** The players of the game that ended, as the device of `viewer` has them. */
  playersAtTheEndSeenBy(viewer: string): Promise<readonly PlayerAtTheEndView[]>;
  /** The last game sent, as kept. */
  lastSentGame(): Promise<SentGameKept>;
  /** The nickname the sent game of the scenario keeps for the device of `user`; none if none. */
  nicknameKeptFor(user: string): Promise<string | undefined>;
  /** What the product analytics counted of the games `user` sent and of the links they shared. */
  sentGamesCountedOf(user: string): Promise<SentGamesCounted>;
  /** From the end of the game, `player` goes back to the start, out of the room. */
  goHomeFromTheEnd(player: string): Promise<void>;
  /**
   * From the end of the game, `player` shares TheLever with another group: the message they get to
   * send, and its link. Only on the device.
   */
  shareTheLeverFromTheEnd(player: string): Promise<SharedMessage>;
  /**
   * From the end of the game, `player` chooses to share TheLever with another group, as the device
   * tells the room server, with how it ended there.
   */
  chooseToShareTheLeverAtTheEnd(player: string): Promise<void>;
  /** Whether the end of the game offers `player` to share TheLever. Only on the device. */
  offeredToShareTheLever(player: string): Promise<boolean>;
  /** `user`, on a device that has never used TheLever, opens a link they were sent. */
  openOnANewDevice(user: string, link: string): Promise<void>;
  /** Where the first visit of `user`, the visitor if none, says it came from. */
  originOfTheFirstVisit(user?: string): Promise<Readonly<Record<string, unknown>> | undefined>;
  /** Whether `user` is on the home screen, out of any room. */
  homeShownTo(user: string): Promise<boolean>;
  /**
   * The end of the game offers `user` to install TheLever, as the device tells the room server,
   * and they install it from there.
   */
  installFromTheEndOfTheGame(user: string): Promise<void>;
  /** What the product analytics counted of the offer to install TheLever to `user`, in order. */
  installOffersCountedOf(user: string): Promise<readonly ('offered' | 'accepted')[]>;
  /** The facts of those kinds the product analytics keeps of `user`, whole, in the order they happened. */
  factsCountedOf(
    user: string,
    kinds: readonly AnalyticsEventKind[],
  ): Promise<readonly Readonly<Record<string, unknown>>[]>;
  /** `host` restarts the game in progress from the menu of the game, and confirms it. */
  restartGame(host: string): Promise<void>;
  /** Whether `player` is offered to restart the game in progress. */
  canRestartGame(player: string): Promise<boolean>;
  /** The stage the room keeps for the game of the scenario: rounds, results, ended or stopped. */
  stageOfTheGame(): Promise<GameStage>;
  /** The positions (from 1) of the dilemmas of the game the room counts as played. */
  playedInTheRoom(): Promise<number[]>;
  /** The rounds (from 1) the lobby of `viewer` says have no dilemmas left the room has not played. */
  roundsWithoutNewDilemmasSeenBy(viewer: string): Promise<number[]>;
  /** `player` opens their card, or that of the group, to share it. */
  openCard(player: string): Promise<CardView>;
  /** `player` turns on, on the card they have open, the nicknames of the others. */
  showNicknamesOnTheCard(player: string): Promise<CardView>;
  /** What the vote predictions of `player` scored in each dilemma revealed so far; null for none made. */
  pointsOf(
    player: string,
  ): Promise<{ readonly position: number; readonly points: number | null }[]>;

  /** `player` reports the dilemma of the round, in its decision or its reveal, with a comment if given. */
  report(player: string, reason: ReportReason, comment?: string): Promise<ReportedDilemma>;
  /** Whether `player` is offered to report the dilemma of the round. */
  canReport(player: string): Promise<boolean>;
  /** Whether the screen of `player` told them the team will review what they reported. */
  toldTheTeamWillReview(player: string): Promise<boolean>;
  /** Whether anything on the screen of `viewer`, or in what the room told them, says someone reported. */
  knowsAboutAReport(viewer: string): Promise<boolean>;
  /** `player` touches the avatar of `other`, in the lobby or in the reveal, and reports their nickname. */
  reportNickname(player: string, other: string): Promise<void>;

  // My dilemmas: the dilemmas a player creates, private or published in the catalog

  /**
   * `player` tries to create a dilemma: the form opens, they are asked to register or sign in, or
   * they are told the curation team blocked them.
   */
  tryToCreateADilemma(player: string): Promise<'form' | 'sign-in' | 'blocked'>;
  /** Why the curation team blocked `player`, as they read it when they try to create a dilemma; none if it did not. */
  blockSeenBy(player: string): Promise<StatementOfReasonsView | null>;
  /** From now on, the automatic filter says of that dilemma what it says of those with that trait. */
  theFilterNowFinds(dilemmaId: string, trait: DilemmaTrait): Promise<void>;
  /** As theFilterNowFinds, of its translation into that language only. */
  theFilterNowFindsInTheTranslation(
    dilemmaId: string,
    language: DilemmaLanguage,
    trait: DilemmaTrait,
  ): Promise<void>;
  /** What the sheet to publish that dilemma of `player` says, which they open and close. */
  publishWarningSeenBy(player: string, dilemmaId: string): Promise<PublishWarningView>;
  /** `player` publishes that private dilemma of theirs in the catalog, and confirms it. */
  publishDilemma(player: string, dilemmaId: string): Promise<PublishOutcome>;
  /** `player` under 18 chooses to publish that dilemma: whether they are told it is only for adults. */
  toldPublishingIsForAdults(player: string, dilemmaId: string): Promise<boolean>;
  /** `player` makes that public dilemma of theirs private. */
  makeDilemmaPrivate(player: string, dilemmaId: string): Promise<void>;
  /** `player` corrects the translation of that private dilemma of theirs into that language. */
  correctTranslation(
    player: string,
    dilemmaId: string,
    language: DilemmaLanguage,
    text: string,
  ): Promise<void>;
  /** The job that evaluates the dilemmas in exploration runs once. */
  evaluateTheExploration(): Promise<void>;
  /** That dilemma left the exploration before the scenario: written where Dilemmas keeps it. */
  takeOutOfTheExploration(dilemmaId: string): Promise<void>;
  /** In the preview of the changes of a public dilemma, `player` chooses to save them. Only on screen. */
  publicChangesWarningSeenBy(player: string): Promise<PublicChangesWarningView | null>;
  /** `player` goes on editing after that warning, and goes back to the form: what it holds. Only on screen. */
  keepEditing(player: string): Promise<string>;
  /** From their dilemmas, `player` writes a new dilemma and opens its preview. */
  openThePreview(player: string, draft?: DilemmaDraft): Promise<DilemmaPreviewView>;
  /**
   * From their dilemmas, `player` writes a new dilemma and asks for its preview, which the app does
   * not give past the daily limit or while the automatic filter is unavailable.
   */
  askForThePreview(
    player: string,
    draft?: DilemmaDraft,
  ): Promise<DilemmaPreviewView | DilemmaNotReviewedView>;
  /** Before the scenario, `player` asked for that many previews or saves of dilemmas on that day. */
  askedTheFilterBefore(
    player: string,
    asked: {
      readonly kind: 'previews' | 'saves';
      readonly times: number;
      readonly day: 'today' | 'yesterday';
    },
  ): Promise<void>;
  /** From now on, until the scenario ends, the automatic filter cannot review dilemmas. */
  makeTheFilterUnavailable(): Promise<void>;
  /** `player` saves the dilemma whose preview they have open. */
  saveFromThePreview(player: string): Promise<SaveDilemmaOutcome>;
  /** In the preview, the player goes back to the dilemma as they wrote it, without the correction of its spelling. */
  undoTheSpellingCorrection(player: string): Promise<void>;
  /** `player` writes a new dilemma and saves it from its preview. */
  createDilemma(player: string, draft?: DilemmaDraft): Promise<SaveDilemmaOutcome>;
  /** In the form of a dilemma with that many options, how many it has after `player` adds one. */
  optionsAfterAddingOne(player: string, options: number): Promise<number>;
  /** Whether the form of a dilemma offers `player` to save it without translating it. */
  translationsCanBeTurnedOff(player: string): Promise<boolean>;
  /** The dilemmas of `player`, as their list shows them: the private tab, then the public one. */
  myDilemmasSeenBy(player: string, search?: MyDilemmasSearch): Promise<MyDilemmaView[]>;
  /** The tabs of their dilemmas, as `player` opens them. */
  myDilemmaTabsSeenBy(player: string): Promise<MyDilemmaTabsView>;
  /** The block of dilemmas of the home of `player`. */
  homeDilemmasSeenBy(player: string): Promise<HomeDilemmasView>;
  /**
   * That dilemma of `creator` was published and entered the general catalog before the scenario:
   * written where Dilemmas keeps it, since the exploration takes 50 players.
   */
  publishInTheCatalog(creator: string, dilemmaId: string): Promise<void>;
  /** `player` chooses «Jugar en vivo» on the page of that dilemma of theirs: the form to create a room with it. */
  playMyDilemma(player: string, dilemmaId: string): Promise<void>;
  /** `player` chooses «Enviar al grupo» on the page of that dilemma of theirs: the steps to send a game. */
  sendMyDilemma(player: string, dilemmaId: string): Promise<void>;
  /** That dilemma of `player`, as they open it from their dilemmas. */
  myDilemmaSeenBy(player: string, dilemmaId: string): Promise<MyDilemmaDetailView>;
  /** `player` opens that dilemma of theirs, changes it and opens the preview of the changes. */
  editDilemma(player: string, dilemmaId: string, change: DilemmaDraft): Promise<DilemmaPreviewView>;
  /** `player` discards the changes in review of that dilemma of theirs. */
  discardChangesInReview(player: string, dilemmaId: string): Promise<void>;
  /** `player` deletes that dilemma of theirs. */
  deleteDilemma(player: string, dilemmaId: string): Promise<void>;
  /**
   * The text a new game of a room of its own, where `creator` puts that dilemma of theirs, plays it
   * with, as `creator` sees it.
   */
  textANewGamePlays(creator: string, dilemmaId: string): Promise<string>;
  /**
   * That dilemma of `creator` is played in games of rooms of their own, one per number, with that
   * many answers each, which vote its options in turn; each game reacts to it once. Only in the
   * application.
   */
  playedInGames(creator: string, dilemmaId: string, answers: readonly number[]): Promise<void>;
  /** How many answers the games kept to that version of the dilemma. Only in the application. */
  answersToVersion(dilemmaId: string, version: number): Promise<number>;
  /** The versions of that dilemma in every language, the original first. */
  translationsOf(dilemmaId: string): Promise<DilemmaTranslationView[]>;
  /** That many players like the current version of that dilemma. */
  likedBy(dilemmaId: string, count: number): Promise<void>;
  /** Its creator likes the current version of that dilemma, in a game. */
  likedByItsCreator(creator: string, dilemmaId: string): Promise<void>;
  /** How many players like the current version of that dilemma. */
  likesOf(dilemmaId: string): Promise<number>;

  // The catalog

  /**
   * `player` gives «Buen dilema» from the catalog to that dilemma, or to the first one of the
   * catalog they did not create; which one it was.
   */
  likeFromCatalog(player: string, dilemmaId?: string): Promise<string>;
  /**
   * Where the like of `player` to that dilemma was given, as it is kept: in the reveal of a game or
   * from the catalog; none if they do not like it. Only in the application.
   */
  likeGivenTo(player: string, dilemmaId: string): Promise<'game' | 'catalog' | undefined>;
  /** `player` plays that dilemma in a room of their own and gives it «Buen dilema» in its reveal. */
  likeInTheRevealAfterPlaying(player: string, dilemmaId: string): Promise<void>;
  /** The catalog as `player` opens it from the home, with that search: the rows of its first page, in order. */
  catalogSeenBy(player: string, search?: CatalogSearch): Promise<CatalogRowView[]>;
  /** How many dilemmas the catalog says it has for that search of `player`, in every page. */
  catalogSizeSeenBy(player: string, search?: CatalogSearch): Promise<number>;
  /** The catalog as `player` has it on screen, without opening it again. Only on screen. */
  catalogOnScreenOf(player: string): Promise<CatalogOnScreen>;
  /** `player` opens the catalog and its filters, and chooses those categories. Only on screen. */
  openTheCatalogFilters(player: string, categories?: readonly Category[]): Promise<void>;
  /** The filters `player` has open. Only on screen. */
  catalogFiltersSeenBy(player: string): Promise<CatalogFiltersView>;
  /** `player` takes away the filter of that category from over the list. Only on screen. */
  removeTheCatalogFilter(player: string, category: Category): Promise<void>;
  /** `player` removes the filters where the list is empty. Only on screen. */
  removeTheFiltersOfTheEmptyCatalog(player: string): Promise<void>;
  /** `player` opens the first dilemma of the list they have on screen and goes back. Only on screen. */
  openACatalogDilemmaAndGoBack(player: string): Promise<void>;
  /** `player` opens that dilemma in the catalog, from its row. */
  catalogDilemmaSeenBy(player: string, dilemmaId: string): Promise<CatalogDilemmaView>;
  /** `player` opens their own dilemma from its row of the catalog: whether what opens shows how it is doing. */
  howItIsDoingFromTheCatalog(player: string, dilemmaId: string): Promise<boolean>;
  /**
   * That dilemma was played in games of other players, one per number, with that many answers
   * each, which vote its options in turn; each game reacts to it once.
   */
  playedByOthers(dilemmaId: string, answers: readonly number[]): Promise<void>;
  /** That dilemma was played in a game of other players, with that many votes for each option. */
  votedByOthers(dilemmaId: string, votes: readonly number[]): Promise<void>;
  /** `player` chooses «Jugar en vivo» in the detail of that dilemma: the form to create a room with it. */
  playFromTheCatalog(player: string, dilemmaId: string): Promise<void>;
  /** `player` creates the room the form they have open offers, as it comes. */
  createTheRoomWithTheFirstDilemma(player: string): Promise<RoomOfTheFirstDilemmaView>;
  /** `player` chooses «Enviar al grupo» in the detail of that dilemma: the steps to send a game. */
  sendFromTheCatalog(player: string, dilemmaId: string): Promise<void>;
  /**
   * `player` chooses «Votar a solas» in the detail of that dilemma and votes its first option,
   * predicting that half the world voted the same: whether the app took the vote.
   */
  voteAloneFromTheCatalog(player: string, dilemmaId: string): Promise<boolean>;
  /** `player` opens the catalog, a dilemma of its list, and goes back to the list. Only on screen. */
  comeBackToTheCatalogFromADilemma(player: string): Promise<void>;
  /** `player` reports that dilemma from its detail in the catalog as confusing. */
  reportFromTheCatalog(player: string, dilemmaId: string): Promise<ReportedDilemma>;
  /** After which dilemmas of the first page of the catalog `player` browses, in that order, a banner ad is. Only on screen. */
  catalogAdsSeenBy(
    player: string,
    order: 'best' | 'newest',
  ): Promise<{ readonly rows: number; readonly adsAfter: readonly number[] }>;
  /** Whether Moderation still has that version of the dilemma for its report. Only in the application. */
  keptForTheReport(dilemmaId: string): Promise<boolean>;
  /** Whether that dilemma, of any player, is withdrawn. Only in the application. */
  isWithdrawn(dilemmaId: string): Promise<boolean>;
  /** Whether that dilemma still says which player created it. */
  isLinkedToAPlayer(dilemmaId: string): Promise<boolean>;
  /** Whether `viewer` is offered to share the result of the dilemma of the reveal. */
  offeredToShareTheResult(viewer: string): Promise<boolean>;
  /** What the preview `player` has open says besides the dilemma. Only on screen. */
  previewNotesSeenBy(player: string): Promise<PreviewNotesView>;
  /** What the preview of the changes `player` has open marks as changing. Only on screen. */
  changesMarkedInThePreview(player: string): Promise<ClassificationPart[]>;
  /** `player` opens that dilemma of theirs to edit it, and changes nothing. Only on screen. */
  openToEdit(player: string, dilemmaId: string): Promise<void>;
  /** `player` writes that question in the form they have open, without saving. Only on screen. */
  writeTheQuestion(player: string, question: string): Promise<void>;
  /** Whether the form `player` has open lets them go on to the preview. Only on screen. */
  canGoOnToThePreview(player: string): Promise<boolean>;
  /** Whether `player` is asked whether to discard the changes of the form. Only on screen. */
  askedToDiscardTheChanges(player: string): Promise<boolean>;
  /** `player` opens the picker of that round of the lobby. Only on screen. */
  openRoundPicker(player: string, round: number): Promise<void>;
  /** The tab the picker `player` has open shows. Only on screen. */
  pickerTabSeenBy(player: string): Promise<'catalog' | 'mine'>;
  /** Whether the tab of their dilemmas in the picker `player` has open asks to sign in. Only on screen. */
  mineTabAsksToSignIn(player: string): Promise<boolean>;
  /** Whether the home of `player` shows their dilemmas. Only on screen. */
  homeShowsMyDilemmas(player: string): Promise<boolean>;

  // Moderation (CU-08 and CU-11)

  /** The job of moderation runs once: the issues reach the repository and the decisions apply. */
  syncModeration(): Promise<void>;
  /** The issues of the moderation repository, the oldest first. */
  moderationIssues(): Promise<ModerationIssueView[]>;
  /** The comments of the reports Moderation keeps, in its database. Only in the application. */
  storedReportComments(): Promise<string[]>;
  /**
   * The team decides the last issue of that content in the repository, blocking who created the
   * dilemma too if asked, then the job runs.
   */
  teamDecides(
    issue: { readonly dilemmaId: string } | { readonly nickname: string } | 'the last one',
    decision: 'withdraw' | 'restore' | 'keep' | 'approve' | 'reject',
    also?: { readonly blocksTheCreator: boolean },
  ): Promise<void>;
  /** The team labels the issue of that dilemma, which blocked its creator, to unblock them, then the job runs. */
  teamUnblocksTheCreatorOf(dilemmaId: string): Promise<void>;
  /** A dilemma of the catalog that suits any room, for what happens to it outside a game. */
  aCatalogDilemma(): Promise<ReportedDilemma>;
  /** That many different players report that dilemma. */
  reportedByDifferentPlayers(dilemmaId: string, count: number): Promise<void>;
  /** Whether the issues of the repository mention `player` by their nickname or their identity. */
  issuesMention(player: string): Promise<boolean>;
  /** Whether a new game may play that dilemma. */
  isPlayableInNewGames(dilemmaId: string): Promise<boolean>;
  /** Someone who does not use the app sends the web form of illegal content. */
  sendIllegalContentNotice(form: IllegalContentNoticeForm): Promise<void>;
  /** Whether the web form said the notice was received. */
  noticeAcknowledged(): Promise<boolean>;
  /** The emails the app sent to that address, the oldest first. Only in the application. */
  emailsTo(address: string): Promise<EmailView[]>;
  /** `player` opens the app: the moderation notices they get, which they then see. */
  moderationNoticesOn(player: string): Promise<ModerationNoticeView[]>;
  /** The nickname `viewer` sees `player` by in the room. */
  nicknameOfIn(viewer: string, player: string): Promise<string>;
  /** `player` takes the skip the screen offers once they reported the dilemma as offensive. */
  skipReportedDilemma(player: string): Promise<void>;
  /** Who `viewer` sees as the host during the game, by name. */
  hostSeenBy(viewer: string): Promise<string>;
  /** `player` leaves the game on purpose. */
  leave(player: string): Promise<void>;
  /** `player` opens the address of a game that no longer exists. Only on the device (@screen). */
  openGoneGame(player: string): Promise<void>;
  /** Whether `player` is told the game they opened is gone. Only on the device (@screen). */
  toldGameIsGone(player: string): Promise<boolean>;
  /** `player` goes back to the start from the screen that tells them so. Only on the device (@screen). */
  goBackToTheStart(player: string): Promise<void>;

  // Sound and motion: they happen only on the device (@screen).

  /** The moments whose sound the screen of `player` played since it last opened, in order. */
  soundsHeardBy(player: string): Promise<string[]>;
  /** How many times the device of `player` vibrated since its screen last opened. */
  vibrationsOf(player: string): Promise<number>;
  /** Whether the device of `player` could play a sound now: its audio running, every sound loaded. */
  canSound(player: string): Promise<boolean>;
  /** `player` mutes the game from the screen they are on: the lobby or the menu of the game. */
  mute(player: string): Promise<void>;
  /** Whether the screen of `player` shows the game muted. */
  isMuted(player: string): Promise<boolean>;
  /** `player` mutes the game in the settings, from the start of the app. */
  muteInTheSettings(player: string): Promise<void>;
  /** `player` closes the app and opens it again on the same device, and touches the screen. */
  reopenApp(player: string): Promise<void>;
  /** The device of `player` asks for reduced motion; before their screen first opens. */
  reduceMotionFor(player: string): void;
  /** What moved or changed size on the screen of `player` since it last opened. */
  movementsSeenBy(player: string): Promise<string[]>;
  /** The time per dilemma of the round reaches its last seconds on every screen. */
  reachLastSeconds(): Promise<void>;

  /**
   * The curation team approves a new dilemma in the curated catalog and the catalog is loaded
   * into the app; returns its id. Only in the application.
   */
  curationTeamCreatesADilemma(): Promise<string>;
  /** Whether the public dilemma with that id has that status at its current version. Only in the application. */
  dilemmaHasStatus(dilemmaId: string, status: 'in-catalog' | 'in-exploration'): Promise<boolean>;

  /**
   * The curation team approves a dilemma with that name in the curated catalog, for everyone unless
   * for adults, not compromising unless said, without reviewed arguments, and the catalog is loaded
   * into the app.
   */
  catalogDilemmaNamed(
    name: string,
    facts?: { readonly minimumAge?: 16 | 18; readonly compromising?: boolean },
  ): Promise<string>;
  /** A dilemma of a player with that name, private or in exploration. Only in the application. */
  dilemmaOutsideTheCatalogNamed(name: string, kind: 'private' | 'in-exploration'): Promise<void>;
  /** The curation team reviews the arguments of the dilemma, and the catalog is loaded again. */
  reviewArgumentsOf(name: string): Promise<void>;
  /** The curation team discards the dilemma, and the catalog is loaded again. */
  removeFromTheCatalog(name: string): Promise<void>;
  /** The job generates the public web from the catalog, as every day. */
  generatePublicPages(): Promise<void>;
  /**
   * Where the page of the public web in Spanish links to the donation page: the home, the first
   * category or the page of the dilemma with that name.
   */
  donationLinksOn(page: 'home' | 'category' | { readonly dilemma: string }): Promise<DonationLinks>;
  /** A visitor opens the root of the public web from a link that says where it comes from. */
  openThePublicWebFrom(source: string, campaign: string): Promise<void>;
  /** The visitor chooses to play on the home of the public web they have open. */
  playFromThePublicHome(): Promise<void>;
  /** The public page of the dilemma in that language as a visitor opens it; none if it has none. */
  publicPageOf(name: string, language: DilemmaLanguage): Promise<PublicPageView | undefined>;
  /** A visitor on the public page of the dilemma in Spanish chooses that language in its menu. */
  switchLanguageOfThePublicPage(name: string, language: DilemmaLanguage): Promise<PublicPageView>;
  /** The status code the address of the public page of the dilemma answers with. */
  statusOfThePublicPageOf(name: string): Promise<number>;
  /** Whether the sitemap of the public web lists the page of the dilemma. */
  sitemapIncludes(name: string): Promise<boolean>;
  /** A visitor chooses to play the dilemma with the group on its public page, in Spanish unless said. */
  playWithTheGroupFromThePublicPage(name: string, language?: DilemmaLanguage): Promise<void>;
  // Settings: only on the device (@screen).

  /** `user` opens the settings from the start of the app. */
  openSettings(user: string): Promise<void>;
  /** `user`, in the settings, chooses that language for the app. */
  chooseTheLanguageOfTheApp(user: string, language: DilemmaLanguage): Promise<void>;
  /** The language the screen of `user` is in, if it changed without opening the app again. */
  languageShownTo(user: string): Promise<DilemmaLanguage | undefined>;
  /** Whether the settings `user` has open offer anything about the declared age. */
  settingsOfferTheAge(user: string): Promise<boolean>;
  /** `user` opens How TheLever is funded from the settings and reads it. */
  fundingSeenInTheSettings(user: string): Promise<FundingView>;
  /** Where the first row of the settings `user` has open leads, if it is the way to donate. */
  firstRowOfTheSettings(
    user: string,
  ): Promise<{ readonly donation: boolean; readonly href?: string }>;
  /** `user` opens Credits and licences from the settings, and its licence notices. */
  creditsSeenInTheSettings(user: string): Promise<CreditsView>;
  /** What «Contact and reports» shows, opened from the settings. Only on the device. */
  contactSeenInTheSettings(user: string): Promise<ContactView>;
  /** The donation page of the environment the app and the web link to. */
  donationPage(): string;

  /** A visitor with a device in Spanish who never chose a language in the app. */
  visitorWithoutAChosenLanguage(): Promise<void>;
  /** The language the app the visitor opened from the public web is in. */
  languageOfTheApp(): Promise<DilemmaLanguage | undefined>;
  /** Whether the public page the visitor has open shows an ad in the space below the arguments. */
  bannerAdBelowTheArguments(): Promise<boolean>;
  /** A visitor chooses to vote and see what the world did on the public page of the dilemma, in Spanish. */
  voteFromThePublicPage(name: string): Promise<void>;
  /** The dilemma the app the visitor opened offers to vote alone, if it offers one. */
  dilemmaReadyToVoteAlone(): Promise<string | undefined>;
  /** Whether the app the visitor opened says the dilemma to play with the group is not available. */
  dilemmaToVoteIsUnavailable(): Promise<boolean>;
  /** The visitor is on a device that has never used TheLever, in the EEA. */
  visitorOnANewDevice(): Promise<void>;
  /** The screen of the first access, or of the app, the visitor is on. */
  firstAccessScreenOfTheVisitor(): Promise<FirstAccessScreen>;
  /** The visitor finishes the first access where the app has it, as an adult of 30. */
  visitorFinishesTheFirstAccess(): Promise<void>;
  /**
   * `user`, the visitor if none, votes the dilemma alone in the app: its first option, predicting
   * that half the world voted the same.
   */
  voteAlone(name: string, user?: string): Promise<void>;
  /**
   * `user` tries to vote the dilemma alone in the app, on a device that keeps no vote of theirs:
   * whether the world result counted it.
   */
  tryToVoteAlone(user: string, name: string): Promise<boolean>;
  /** The visitor objects to product analytics, before voting anything. */
  visitorObjectsToProductAnalytics(): Promise<void>;
  /** The facts the product analytics keeps of the dilemmas the visitor voted alone from the web. */
  votesAloneCountedOfTheVisitor(): Promise<readonly Readonly<Record<string, unknown>>[]>;
  /** The answers the world result of the dilemma counts, once the results of the day are published. */
  worldAnswersOf(name: string): Promise<number>;
  /** Whether anything kept links the visitor to the option they voted. */
  voteOfTheVisitorIsKept(): Promise<boolean>;
  /** The dilemma, in the general catalog with its arguments reviewed, has that many answers in its published world result. */
  dilemmaWithWorldAnswers(name: string, answers: number): Promise<void>;
  /** What the visitor sees of the world result after voting alone. */
  worldResultSeen(): Promise<WorldResultView>;
  /**
   * A visitor opens the link of the dilemma with that name, as a player shares it: on the public
   * web, which sends it on. `shared`, with what the app adds to say a player shared it.
   */
  openTheLinkOfTheDilemma(name: string, shared?: boolean): Promise<void>;
  /** The name of the dilemma whose public page the visitor is on; none anywhere else. */
  publicPageTheVisitorIsOn(): Promise<string | undefined>;
  /** The dilemma a link a player shared is of; none if it is not the link of a dilemma. */
  dilemmaOfTheLink(link: string): Promise<LinkedDilemmaView | undefined>;
  /**
   * «Compartir el dilema» of today's dilemma of that ambience, on the step to vote it or on its
   * result, which shows too few answers: what the player gets to send.
   */
  shareTheDailyDilemma(
    user: string,
    ambience: DailyAmbience,
    from: 'vote' | 'result',
  ): Promise<SharedMessage>;
  /** Whether the screen of the player still has today's dilemma to vote, with its options. */
  dailyDilemmaToVoteOn(user: string): Promise<boolean>;
  /** «Compartir el dilema» from the detail of that dilemma of the catalog: what the player gets to send. */
  shareFromTheCatalog(player: string, dilemmaId: string): Promise<SharedMessage>;
  /** Whether the result of the dilemma the visitor voted alone offers «Compartir el dilema». */
  offeredToShareTheDilemma(): Promise<boolean>;
  /** The name of the dilemma whose detail of the catalog the visitor is on; none anywhere else. */
  catalogDetailTheVisitorIsOn(): Promise<string | undefined>;
  /** «Compartir» of the card the user has open: the link the card goes with. The visitor, by default. */
  linkOfTheCardOf(user?: string): Promise<string>;
  /** «Compartir el resultado» of the dilemma the visitor voted alone, which opens its card. */
  shareTheWorldResult(): Promise<void>;
  /** Whether the result of the dilemma the visitor voted alone offers «Compartir el resultado». */
  offeredToShareTheWorldResult(): Promise<boolean>;
  /** The card of the result of the dilemma the visitor voted alone; none if it is not open. */
  worldCardOfTheVisitor(): Promise<WorldCardView | undefined>;
  /**
   * The visitor creates the room the screen offers to play the dilemma with the group, with that
   * ambience or, without one, the ambience the screen comes with.
   */
  createTheRoomOfTheDilemma(ambience?: Ambience): Promise<void>;
  /** `player`, the visitor if none, opens the link to play the dilemma with the group, as a QR leads to it. */
  openTheLinkToPlayWithTheGroup(name: string, player?: string): Promise<void>;
  /** Whether whoever opened that link was told the dilemma is only for people 18 or over. */
  toldTheDilemmaIsOnlyForAdults(): Promise<boolean>;
  /** The ambience the screen to play the dilemma with the group comes with. Only on screen. */
  ambienceChosenToPlayTheDilemma(): Promise<Ambience | undefined>;
  /** Whether the card of the first dilemma showed it left out of the room as it was created. Only on screen. */
  startingDilemmaLeftOut(): Promise<boolean>;
  /** The name of the dilemma the screen to create the room says the game starts with, before creating it. */
  startingDilemmaShownToTheVisitor(): Promise<string | undefined>;
  /** The name of the specific dilemma of round 1 of the room the visitor created; none if it is not specific. */
  firstRoundDilemmaOfTheVisitorRoom(): Promise<string | undefined>;

  // Privacy and data.

  /** `user` objects to product analytics in the settings. */
  objectToProductAnalytics(user: string): Promise<void>;
  /** How many analytics events the room server keeps of `user`. */
  analyticsEventsOf(user: string): Promise<number>;
  /** `user` opens the app for the first time from a link with those parameters of its origin. */
  openAppFrom(user: string, origin: VisitOriginView): Promise<void>;
  /** Where the first visit of `user` came from, as the room server keeps it. */
  firstVisitOf(user: string): Promise<VisitOriginView | undefined>;
  /**
   * Someone sends the team a request by email to delete the data of `user`, with the code their
   * device shows or without it, and the team carries it out as the request allows.
   */
  sendDataDeletionByEmail(user: string, withTheCode: boolean): Promise<void>;
  /** Whether the last request by email was carried out, and the answer it got when it was not. */
  lastRequestByEmail(): Promise<{ readonly carriedOut: boolean; readonly reply?: string }>;
  /** `user` asks for their data to be deleted in the settings, and confirms it. */
  requestDataDeletion(user: string): Promise<void>;
  /** The deletion job runs, as it does every day. */
  runTheDeletionJob(): Promise<void>;
  /** What the room server keeps of `user`, one section per store, as their downloaded file would. */
  personalDataOf(user: string): Promise<Readonly<Record<string, unknown>>>;
  /** `user`, in Your permissions, chooses to withdraw the game consent: the warning shows. */
  chooseToWithdrawTheGameConsent(user: string): Promise<void>;
  /** What the warning before withdrawing the game consent tells `user`. */
  withdrawalWarningSeenBy(
    user: string,
  ): Promise<{ readonly blocksRooms: boolean; readonly deletesData: boolean }>;
  /** `user` confirms the withdrawal of the game consent. */
  confirmTheWithdrawal(user: string): Promise<void>;
  /** How many answers and reactions of `user` the rooms still kept have. */
  gameDataOf(user: string): Promise<number>;
  /** The code «Your data» shows `user`, and the one the room server keeps of them, as written. */
  requestCodeSeenBy(user: string): Promise<RequestCodeView>;
  /** `user` opens «Delete my data» in the settings. */
  openTheDeletion(user: string): Promise<void>;
  /** What «Delete my data» tells `user` before they confirm. */
  deletionExplainedTo(user: string): Promise<{
    readonly deleted: boolean;
    readonly kept: boolean;
    readonly nicknameAsPlayer: boolean;
  }>;
  /** Whether the device of `user` keeps nothing of them, signed out of their identity. */
  signedOutAtOnce(user: string): Promise<boolean>;
  /** `user` opens «Cookies and ads» in the settings: the cookie manager opens again. */
  openCookieChoices(user: string): Promise<void>;
  /** Whether `user` changes what they allow in the cookie manager opened again, ads included. */
  cookieChoicesChangeableBy(user: string): Promise<boolean>;
  /** The age `user` declared, as the first access their device goes on with keeps it, today. */
  declaredAgeOf(user: string): Promise<number | undefined>;
  /** The browser data of the device of `user` are deleted: it goes on as a new device. */
  deleteTheBrowserData(user: string): Promise<void>;

  // Accounts and the history (glossary, «Cuenta» and «Historial»). A device is called by its user.

  /**
   * `user` registers an account with that email from their device, opening the link sent to it:
   * the device keeps its identity, which is now the account's, and its history goes to the account.
   */
  register(user: string, email: string): Promise<void>;
  /**
   * `user` signs in on their device to the account of that email, opening the link sent to it: the
   * device takes the identity of the account, what it had passes to the account, and its history
   * joins that of the account.
   */
  signIn(user: string, email: string): Promise<void>;
  /**
   * `user` signs out of the account on their device: it goes on as a new identity, with the first
   * access and the consents of the account, and forgets what is the account's: the history and the
   * dilemmas played.
   */
  signOut(user: string): Promise<void>;
  /** The email of the account the device of `user` is signed in to; none if it has no account. */
  signedInAs(user: string): Promise<string | undefined>;
  /**
   * `user` plays that many games to their end on their device, each in a room of their own with two
   * others, as its host: the device keeps each one in its history.
   */
  playGames(user: string, count: number): Promise<void>;
  /** `user` opens the history on their device: the games it shows, the latest first. */
  historySeenBy(user: string): Promise<readonly HistoryGameView[]>;
  /** The history the room server keeps in the account the device of `user` is signed in to. */
  historyKeptInTheAccount(user: string): Promise<readonly HistoryGameView[]>;
  /** The dilemmas the device of `user` keeps as played, which it sends on entering a room. */
  dilemmasPlayedOnTheDevice(user: string): Promise<readonly string[]>;
  /**
   * Whether the authentication provider still has the identity the device of `user` had before
   * signing in to the account.
   */
  identityBeforeSigningInExists(user: string): Promise<boolean>;
  /**
   * What the room server keeps under the identity the device of `user` had before signing in to the
   * account, as `personalDataOf` gives it.
   */
  personalDataBeforeSigningIn(user: string): Promise<Readonly<Record<string, unknown>>>;

  // Signing in on the screen: what only the device goes through (only e2e).

  /**
   * From the screen `user` is on, they follow its way to «Entra o crea tu cuenta»: whether that
   * screen opened.
   */
  openTheSignIn(user: string): Promise<boolean>;
  /** What «Entra o crea tu cuenta» tells `user` the email is used for. */
  emailUseToldTo(user: string): Promise<EmailUseView>;
  /** On «Entra o crea tu cuenta», `user` writes the email and asks for the link. */
  requestSignInLink(user: string, email: string): Promise<void>;
  /** How many sign-in links were sent to the email. */
  signInLinksSentTo(email: string): Promise<number>;
  /** The last link sent to the email can no longer be used, as when it expired. */
  expireTheSignInLink(email: string): Promise<void>;
  /** `user` opens on their device the last link sent to the email. */
  openTheSignInLink(user: string, email: string): Promise<void>;
  /** What opening the link told `user`, the last time they opened one or confirmed its email. */
  signInOutcomeSeenBy(user: string): Promise<SignInOutcomeView | undefined>;
  /** On a link opened on a device that did not ask for it, `user` writes the email to confirm it. */
  confirmTheEmail(user: string, email: string): Promise<void>;
  /** Signed in, «Seguir»: back where `user` opened the sign-in. */
  continueAfterSigningIn(user: string): Promise<void>;
  /** On a link that expired, «Mandarme otro enlace»: to the same email. */
  requestAnotherSignInLink(user: string): Promise<void>;
  /** The wait for the link `user` is on, if they are. */
  signInWaitSeenBy(user: string): Promise<SignInWaitView | undefined>;
  /** Once the wait lets them, `user` sends the link again. */
  resendTheSignInLink(user: string): Promise<void>;
  /** `user` opens the history from the settings. */
  openTheHistory(user: string): Promise<void>;
  /** Which of the places the sign-in opens from `user` is on, if any. */
  placeOf(user: string): Promise<AppPlace | undefined>;

  // Sending a game to the group. `sender` is the device that sends it, `user` any device.

  /** `sender` opens the steps to send a game, with the name of the device as their nickname. */
  openTheScreenToSend(sender: string): Promise<void>;
  /** The avatar the steps to send show as the sender's, before sending. */
  avatarToSendWith(sender: string): Promise<string>;
  /** `sender` writes the nickname of another person and tries to add it. */
  addMember(sender: string, nickname: string): Promise<void>;
  /** The nicknames of the others `sender` has added, in order. */
  membersWrittenBy(sender: string): Promise<readonly string[]>;
  /** `sender` goes on to the step of the ambience, from the first one. */
  toTheAmbienceStep(sender: string): Promise<void>;
  /** The ambiences the step offers `sender`, and why each locked one is. */
  ambiencesToSendWith(sender: string): Promise<readonly SendAmbienceOption[]>;
  /** `sender` goes on to the settings of the game, with that ambience. */
  toTheSettingsToSend(sender: string, ambience: Ambience): Promise<void>;
  /** The deadline the settings of `sender` come with, and the ones they offer, in hours. */
  deadlinesToSendWith(
    sender: string,
  ): Promise<{ readonly chosen: number; readonly offered: readonly number[] }>;
  /** Whether the settings of `sender` offer a time per dilemma. */
  timePerDilemmaToSendWith(sender: string): Promise<boolean>;
  /** Where the dilemma of a round can come from, in the settings of `sender`. */
  roundOriginsToSendWith(sender: string): Promise<readonly DilemmaOrigin[]>;
  /** How many dilemmas the settings of `sender` come with, and how many they take at most. */
  dilemmasToSendWith(
    sender: string,
  ): Promise<{ readonly chosen: number; readonly maximum: number }>;
  /** Whether the settings of `sender` let the game be anonymous. */
  anonymousToSendWith(sender: string): Promise<boolean>;
  /**
   * How many each member predicts as the settings of `sender` come, and what they offer; none when
   * the settings have no such setting.
   */
  predictionsToSendWith(sender: string): Promise<
    | {
        readonly chosen: SentGamePredictionsSetup;
        readonly offered: readonly SentGamePredictionsSetup[];
      }
    | undefined
  >;
  /** `sender`, on the settings, makes the game anonymous. */
  chooseAnAnonymousGameToSend(sender: string): Promise<void>;
  /** Whatever `sender` sends, its deadline ends tomorrow at that time («16:00»), on their clock. */
  deadlineEndsTomorrowAt(sender: string, time: string): Promise<void>;
  /** `sender` will close the share sheet without sharing when it opens on sending. */
  closeTheShareSheetOnSending(sender: string): Promise<void>;
  /** `sender` goes through the steps, from where they are, and sends the game as it is set up. */
  sendAGame(sender: string, setup: SentGameSetup): Promise<void>;
  /** What the share sheet that opened on sending had: the message and the link. */
  invitationSharedBy(sender: string): Promise<SentGameInvitationView | undefined>;
  /** Whether `sender` sees that the game has been sent. */
  seesTheGameSent(sender: string): Promise<boolean>;
  /** Whether `sender` can share again the link of the game they sent, without sharing it on sending. */
  canShareTheSentGameAgain(sender: string): Promise<boolean>;
  /** `user` tries to open the steps to send a game. */
  tryToSendAGame(user: string): Promise<void>;
  /** The members of the last game sent, as kept: each nickname, its avatar and whether claimed. */
  membersOfTheSentGame(): Promise<readonly SentMemberKept[]>;
  /** The nickname of the sender of the last game sent. */
  senderOfTheSentGame(): Promise<string>;
  /** From the end of the result of the sent game, `user` chooses to send another to the group. */
  chooseToSendAnother(user: string): Promise<void>;
  /** From the result of today's classic dilemma, which they voted, `user` sends it to a group. */
  chooseToSendTheDailyDilemma(user: string): Promise<void>;
  /**
   * At the end of the game of the room, `user` chooses the dilemma in that position (from 1) to
   * send it to a group; the id of the dilemma.
   */
  chooseToSendADilemmaOfTheGame(user: string, position: number): Promise<string>;
  /**
   * At the end of the result of the sent game, `user` chooses its dilemma in that position (from 1)
   * to send it to a group; the id of the dilemma.
   */
  chooseToSendADilemmaOfTheSentGame(user: string, position: number): Promise<string>;
  /** The ambience the steps of `sender` come with; none to choose. */
  ambienceToSendWith(sender: string): Promise<Ambience | undefined>;
  /** The first round of the game `sender` would send: where its dilemma comes from, and which. */
  firstRoundToSendWith(
    sender: string,
  ): Promise<{ readonly origin: DilemmaOrigin; readonly dilemmaId: string | undefined }>;
  /** Where `user` is on the steps to send a game, and what they have written; none out of them. */
  sendScreenSeenBy(user: string): Promise<SendScreenView | undefined>;

  // Playing a sent game: the sent game of the scenario, unless a step says.

  /** The sent game of the scenario, sent by the device called as its sender, without a screen. */
  sentGameOf(setup: SentGameSetup): Promise<void>;
  /** A device called `device`, without a screen, claims the nickname. */
  claimOnAnotherDevice(device: string, nickname: string): Promise<void>;
  /** `user` opens the link of the sent game of the scenario. */
  openTheSentGameLink(user: string): Promise<void>;
  /** `user` opens a link of a sent game that does not exist. */
  openAnUnknownSentGameLink(user: string): Promise<void>;
  /** The members `user` sees after opening the link, before claiming one; none if they see none. */
  membersSeenBy(user: string): Promise<readonly SentMemberView[]>;
  /** `user` claims the nickname on the screen of the link, which they open if they have not. */
  claimNickname(user: string, nickname: string): Promise<void>;
  /**
   * `user` claims the nickname as `claimNickname` does, changing first the avatar it came with; the
   * avatar chosen, as `PlayerView` writes it.
   */
  claimNicknameWithAnotherAvatar(user: string, nickname: string): Promise<string>;
  /** `user` lets go of the nickname they claimed, from the menu of the sent game, once confirmed. */
  letGoOfTheNickname(user: string): Promise<void>;
  /** Whether `user` may still let go of the nickname they claimed. */
  canLetGoOfTheNickname(user: string): Promise<boolean>;
  /** `user` will not play the sent game, from its menu, once confirmed. */
  sitOut(user: string): Promise<void>;
  /** `user`, who sat out, plays the sent game again. */
  playAgain(user: string): Promise<void>;
  /** `user`, asked who they are, says they are that member and will not play, once confirmed. */
  sitOutAs(user: string, nickname: string): Promise<void>;
  /** `user` will not play the sent game of `sender`, from its menu on the home, once confirmed. */
  sitOutFromTheHome(user: string, sender: string): Promise<void>;
  /** `user` removes the sent game of `sender` from their home, from its menu there. */
  removeFromTheHome(user: string, sender: string): Promise<void>;
  /** Whether `user` is told that they do not play the sent game, as they said. */
  toldTheyDoNotPlay(user: string): Promise<boolean>;
  /** `sender` stops waiting for `member` in their sent game, from managing it. */
  stopWaitingFor(sender: string, member: string): Promise<void>;
  /** `sender` waits again for `member`, whom they had stopped waiting for. */
  waitAgainFor(sender: string, member: string): Promise<void>;
  /** The nicknames the group still waits for, as the room server tells `user`. */
  waitedForInTheSentGame(user: string): Promise<readonly string[]>;
  /** Whether `user` is told, on opening the link, that the group no longer waits for them. */
  toldTheGroupNoLongerWaits(user: string): Promise<boolean>;
  /** `sender` deletes their sent game, from managing it, once confirmed. */
  deleteTheSentGame(sender: string): Promise<void>;
  /** Whether `user` may delete the sent game. */
  canDeleteTheSentGame(user: string): Promise<boolean>;
  /** Whether `user` may close the sent game now. */
  canCloseTheSentGame(user: string): Promise<boolean>;
  /** `sender` closes their sent game now, from managing it, once confirmed. */
  closeNow(sender: string): Promise<void>;
  /** Whether `user` may manage the sent game: stop waiting for someone, close it or delete it. */
  canManage(user: string): Promise<boolean>;
  /** `user` goes back to the home from the menu of the sent game. */
  goBackToTheHomeFromTheSentGame(user: string): Promise<void>;
  /** `user` goes back, as the gesture of the phone or the button of the browser does. */
  goBack(user: string): Promise<void>;
  /** Whether `user` sees the home of the app. */
  homeSeenBy(user: string): Promise<boolean>;
  /** `user` goes to the home of the app. */
  goToTheHome(user: string): Promise<void>;
  /** The sent games the home of `user` lists, in their order (glossary, «Tus partidas»). */
  sentGamesOnTheHome(user: string): Promise<readonly SentGameOnTheHome[]>;
  /** `user` opens the result of the sent game and goes through it to its end. */
  seeTheSentResultToItsEnd(user: string): Promise<void>;
  /** From the end of the result of a sent game, `user` goes back to the reveals of its dilemmas. */
  reviewTheSentDilemmas(user: string): Promise<void>;
  /** Reviewing the result of a sent game, `user` goes straight to the reveal of that dilemma (from 1). */
  goToTheSentReveal(user: string, position: number): Promise<void>;
  /** Reviewing the result of a sent game, `user` goes on to the reveal of the next dilemma. */
  goOnToTheNextSentReveal(user: string): Promise<void>;
  /** The dilemma (from 1) whose reveal of a sent game `user` sees, if any. */
  sentRevealShownTo(user: string): Promise<number | undefined>;
  /** Whether the end of the sent result invites `user` to play live when the group is together. */
  invitedToPlayLiveBy(user: string): Promise<boolean>;
  /** Each of those devices, without a screen, claims the nickname at the same moment. */
  claimAtOnce(devices: readonly string[], nickname: string): Promise<void>;
  /** The nickname the device of `user` has claimed, as kept; none if it claimed none. */
  nicknameClaimedBy(user: string): Promise<string | undefined>;
  /** Whether `user` was told that someone just chose the nickname and to choose another. */
  toldToChooseAnotherNickname(user: string): Promise<boolean>;
  /** Why the link does not let `user` in, if it does not. */
  sentGameRefusalSeenBy(user: string): Promise<SentGameRefusal | undefined>;
  /** Whether «¿Quién eres?» tells `user`, who has chosen no nickname, that the game has closed. */
  toldTheSentGameClosed(user: string): Promise<boolean>;
  /** Whether `user` is asked who they are. */
  askedWhoTheyAre(user: string): Promise<boolean>;
  /** The dilemma `user` answers, if they are on one. */
  sentDilemmaSeenBy(user: string): Promise<SentDilemmaView | undefined>;
  /**
   * The device of `user` answers that many of the dilemmas it has left, every one if none: its first
   * option, and the same predicted of everyone; on its screen, if it has one.
   */
  answerSentDilemmas(user: string, count?: number): Promise<void>;
  /** How many dilemmas the sent game of the scenario plays. */
  dilemmasOfTheSentGame(): Promise<number>;
  /** Whether `user` sees a timer on the dilemma they answer. */
  timerSeenBy(user: string): Promise<boolean>;
  /** `user`, who finished, chooses to change their answers. */
  chooseToChangeTheAnswers(user: string): Promise<void>;
  /** `user` chooses the other option of the dilemma they are changing, and confirms it. */
  changeTheSentAnswer(user: string): Promise<void>;
  /** The text of the option the member of `user` voted in that dilemma (from 1), as kept. */
  sentVoteOf(user: string, position: number): Promise<string | null | undefined>;
  /** The nicknames whose vote the member of `user` predicted in that dilemma (from 1), as kept. */
  sentPredictionsOf(user: string, position: number): Promise<readonly string[] | undefined>;
  /** `user` answers whatever they have left and reaches the end of their part. */
  finishTheSentGame(user: string): Promise<void>;
  /** Who `user` sees is still missing, by their nicknames. */
  missingSeenBy(user: string): Promise<readonly string[]>;
  /** Who `user` sees has voted, by their nicknames. */
  votedSeenBy(user: string): Promise<readonly string[]>;
  /** Who `user` sees does not play, by their nicknames. */
  notPlayingSeenBy(user: string): Promise<readonly string[]>;
  /** How many answers of other members `user` gets to see. */
  othersAnswersSeenBy(user: string): Promise<number>;
  /** `user` chooses to remind the group. */
  remindTheGroup(user: string): Promise<void>;
  /** What the share sheet of the reminder of `user` had. */
  reminderSharedBy(user: string): Promise<SentGameReminderView | undefined>;
  /** Whether the sent game of the scenario is closed. */
  sentGameClosed(): Promise<boolean>;
  /** Whether `user` is told that the result is ready, and can tell the group. */
  resultReadyToldTo(
    user: string,
  ): Promise<{ readonly ready: boolean; readonly canTellTheGroup: boolean }>;
  /** The deadline of the sent game of the scenario ends, and it closes. */
  endTheDeadline(): Promise<void>;
  /** That many hours pass since the sent game closed, and the hourly job runs. */
  letHoursPassSinceTheSentGameClosed(hours: number): Promise<void>;
  /** The dilemmas (from 1) that count as did not vote for the member of `user`, in the result. */
  didNotVoteSeenBy(user: string): Promise<readonly number[]>;
  /** Whether the member of `user` can still answer, or change, the first dilemma. */
  canAnswerTheSentGame(user: string): Promise<boolean>;
  /** `user` goes through the whole result, from the first reveal to the end. */
  sentResultSeenBy(user: string): Promise<SentResultView>;
  /** Whether `user` sees the result of the sent game. */
  sentResultShownTo(user: string): Promise<boolean>;
  /** In the result, `user` likes the dilemma in that position (from 1). */
  likeInTheSentResult(user: string, position: number): Promise<void>;
  /** Whether anything of the sent game of the scenario is kept, and how many likes given in it. */
  whatIsKeptOfTheSentGame(): Promise<{ readonly game: boolean; readonly likes: number }>;

  // The daily dilemma: days count from the clock, in the time zone of each device.

  /** The curation team schedules a classic and a spicy daily dilemma for every day of the month. */
  scheduleTheDailyDilemmas(): Promise<void>;
  /** The daily dilemma of that ambience on the day of the clock in Madrid. */
  dailyDilemmaOfToday(ambience: DailyAmbience): Promise<string>;
  /** The device of `user` uses the app in that language. */
  deviceLanguage(user: string, language: DilemmaLanguage): Promise<void>;
  /** The device of `user` is in that time zone. */
  deviceTimeZone(user: string, timeZone: string): Promise<void>;
  /** `user` opens the home of the app. */
  openTheHome(user: string): Promise<void>;
  /** The daily dilemmas the home of `user` shows, in order. */
  dailyDilemmasSeenBy(user: string): Promise<readonly DailyDilemmaView[]>;
  /** The world result of today's dilemma: that many answers, published or only counted, and that share (of 100) to its first option. */
  worldAnswersOfTheDailyDilemma(world: {
    readonly answers: number;
    readonly firstOption?: number;
    /** Whether the world result already shows them; counted but not yet published if false. */
    readonly published?: boolean;
  }): Promise<void>;
  /** The answers the world result counts of today's classic dilemma, published or not. */
  worldAnswersCountedOfTheDailyDilemma(): Promise<number>;
  /**
   * `user` votes today's dilemma of that ambience alone (the classic one if none), the option in
   * that position (from 0, the first if none), predicting the share of the world for each option,
   * in their order.
   */
  voteTheDailyDilemma(
    user: string,
    vote: {
      readonly worldPrediction: readonly number[];
      readonly option?: number;
      readonly ambience?: DailyAmbience;
    },
  ): Promise<void>;
  /** `user` votes today's classic dilemma alone from its link. Only in the application. */
  voteTheDailyDilemmaFromItsLink(user: string): Promise<void>;
  /** `user` tries to vote today's classic dilemma from the home. */
  tryToVoteTheDailyDilemma(user: string): Promise<void>;
  /** The result of today's classic dilemma `user` sees once voted; none before. */
  dailyResultSeenBy(user: string): Promise<DailyResultView | undefined>;
  /** `user` opens the card to share the result of today's classic dilemma. */
  shareTheDailyResult(user: string): Promise<void>;
  /** `user` turns on showing their vote on the card. */
  showTheVoteOnTheDailyCard(user: string): Promise<void>;
  /** The card `user` has open; none if they have none. */
  dailyCardOf(user: string): Promise<DailyCardView | undefined>;
  /** Whether the vote of `user` to today's classic dilemma is kept, outside their history. */
  dailyVoteKeptOf(user: string): Promise<boolean>;
  /** The clock moves until the next midnight in that time zone. */
  untilMidnightIn(timeZone: string): Promise<void>;
  /** The clock moves that many milliseconds. */
  timePasses(ms: number): Promise<void>;
  /** The hourly job runs: it closes what is due, sends the notices due and forgets what is no longer kept. */
  sweep(): Promise<void>;

  // The world ranking of the daily dilemma: a week goes from Monday to Sunday by the date of the
  // daily dilemma, the same everywhere.

  /**
   * World points of this week or of last week in the world ranking of that ambience, as if the
   * days had ended everywhere: each player with their points of the week, a user by name or else
   * someone the scenario does not name, with their world nickname if given.
   */
  worldPointsOfTheWeek(setup: WorldPointsSetup): Promise<void>;
  /**
   * The world ends today's dilemma of that ambience with 100 answers, `firstShare` of them to its
   * first option, those counted so far included: counted, the job publishes them. Only in the
   * application.
   */
  worldSplitOfToday(ambience: DailyAmbience, firstShare: number): Promise<void>;
  /** Today's daily dilemmas end everywhere: the hourly job runs an hour before, and when they do. Only in the application. */
  endTodayEverywhere(): Promise<void>;
  /** The week of the world ranking ends everywhere, and the hourly job runs. Only in the application. */
  endTheWeekEverywhere(): Promise<void>;
  /** The clock moves until that many weeks after last week ended everywhere, and the hourly job runs. Only in the application. */
  weeksPassSinceLastWeekEnded(weeks: number): Promise<void>;
  /** The world points the room server keeps of `user`, by day. Only in the application. */
  worldPointsKeptOf(user: string): Promise<readonly WorldPointsView[]>;
  /** `user` opens the world ranking of that ambience, the classic one if none. */
  openTheWorldRanking(user: string, ambience?: DailyAmbience): Promise<void>;
  /** The world ranking `user` has open, or the classic one, as its screen shows it. */
  worldRankingSeenBy(user: string): Promise<WorldRankingView>;
  /** `user` chooses that world nickname, and {@link NEW_LEAGUE_AVATAR}, in the world ranking. */
  chooseTheWorldNickname(user: string, nickname: string): Promise<void>;
  /** `user` reports that world nickname of the first places of the classic world ranking, as offensive. */
  reportTheWorldNickname(user: string, nickname: string): Promise<void>;
  /** Whether `member`, having just answered in the league, was offered to predict how the world will split the dilemma. */
  worldPredictionOfferedTo(member: string): Promise<boolean>;
  /** `member` takes the offer after answering today's classic dilemma in the league and predicts the world. Only in the application. */
  predictTheWorldAfterTheLeague(member: string, worldPrediction: readonly number[]): Promise<void>;
  /** Whether `member` can still predict how the world will split today's classic dilemma they answered in the league. Only in the application. */
  canPredictTheWorldAfterTheLeague(member: string): Promise<boolean>;
  /** Whether the result of today's classic dilemma tells `user` the points of their prediction count in the world ranking when the day ends. */
  worldPointsPendingToldTo(user: string): Promise<boolean>;

  // The daily dilemma widget other websites embed. A visitor is called by their name, which names
  // their browser too; the visitor of the public web if none. A visitor the scenario brings in for
  // the widget alone has never used TheLever.

  /** Today's classic daily dilemma, in Madrid, is taken off the schedule. */
  noClassicDilemmaToday(): Promise<void>;
  /** The visitor uses a device that already finished the first access, as an adult. */
  visitorWithTheFirstAccessDone(): Promise<void>;
  /** `visitor` sees the widget on another website that embeds it so. */
  seeTheWidget(embedding?: WidgetEmbedding, visitor?: string): Promise<void>;
  /** What the widget `visitor` sees shows. */
  widgetSeenBy(visitor?: string): Promise<WidgetView>;
  /** `visitor` chooses the option in that position (from 0) in the widget they see, which opens the app. */
  chooseInTheWidget(option: number, visitor?: string): Promise<void>;
  /** The classic daily dilemma the app the widget opened offers to vote, if it offers one now. */
  dailyVoteOpenedFromTheWidget(visitor?: string): Promise<DailyVoteFromTheWidgetView | undefined>;
  /** The source of the campaign the address of the app the widget opened says, if any. */
  campaignSourceOfTheApp(visitor?: string): Promise<string | undefined>;
  /** Whether the browser of `visitor` keeps anything: cookies or storage of any kind. Only on screen. */
  storedOnTheDeviceOf(visitor?: string): Promise<boolean>;
  /** The layout of the widget `visitor` sees, and whether it cuts the dilemma. Only on screen. */
  widgetLayoutSeenBy(visitor?: string): Promise<WidgetLayoutView>;

  // The daily reminder: its notices go to the browser of each device.

  /** `user` votes today's spicy dilemma and turns down the daily reminder it offers. */
  turnDownTheDailyReminder(user: string): Promise<void>;
  /** Whether the last vote of `user`, alone or in a league, offered them the daily reminder. */
  dailyReminderOfferedTo(user: string): Promise<boolean>;
  /** `user` accepts the daily reminder their vote offered them. */
  acceptTheDailyReminder(user: string): Promise<void>;
  /** Whether the daily reminder of `user` is on. */
  dailyReminderOnFor(user: string): Promise<boolean>;
  /** `user` turns the daily reminder on or off in the settings. */
  switchTheDailyReminderInSettings(user: string, on: boolean): Promise<void>;
  /** What the browser of `user` was told when they turned the reminder on, if it could not be. */
  dailyReminderRefusalSeenBy(user: string): Promise<DailyReminderRefusal | undefined>;
  /** The clock moves until the next time that hour starts in that time zone. */
  untilTheHourIn(timeZone: string, hour: number): Promise<void>;
  /** The notices the device of `user` got, in order. */
  noticesOf(user: string): Promise<readonly NoticeView[]>;
  /** `user` opens the last notice they got. */
  openTheLastNotice(user: string): Promise<void>;
  /** The browser of `user` cannot take the notices: an iPhone without the app on the home screen, or blocked. */
  deviceWithoutNotices(user: string, why: DailyReminderRefusal): Promise<void>;

  // The leagues: a member is called by their nickname, which names their device too.

  /** A league, without a screen, founded by `founder` with those members, in that order. */
  leagueOf(league: LeagueSetup): Promise<void>;
  /** The time zone of the league of the scenario. */
  leagueTimeZone(timeZone: string): Promise<void>;
  /** `user`, from today's dilemma, chooses to play it with the league. */
  playTheDailyDilemmaWithTheLeague(user: string): Promise<void>;
  /** `user` creates the league from the screen to create it, with those daily dilemmas; whether it could. */
  createTheLeague(
    user: string,
    league: {
      readonly name: string;
      readonly nickname: string;
      readonly dailyDilemmas: readonly DailyAmbience[];
    },
  ): Promise<boolean>;
  /** Whether the spicy dilemma is locked for `user` on the screen to create a league. */
  spicyLeagueLockedFor(user: string): Promise<boolean>;
  /** Whether `user` can change the daily dilemmas of their league. */
  canChangeTheDailyDilemmasOfTheLeague(user: string): Promise<boolean>;
  /** The daily dilemmas of today the league of `member` plays, classic first. */
  dailyDilemmasOfTheLeagueSeenBy(member: string): Promise<readonly LeagueDailyDilemmaView[]>;
  /** What the share sheet that opened on creating the league had. */
  leagueInvitationSharedBy(user: string): Promise<SharedLink | undefined>;
  /** The nicknames of the members of the league with that name, in the order they joined. */
  membersOfTheLeague(name: string): Promise<readonly string[]>;
  /**
   * `member` changes, from the members of the league of the scenario, their nickname to `nickname`
   * and their avatar to {@link NEW_LEAGUE_AVATAR}; whether the league took it.
   */
  changeTheLeagueProfile(member: string, nickname: string): Promise<boolean>;
  /** The avatar `viewer` sees `member` with among the members of the league; none if not there. */
  leagueMemberAvatarSeenBy(viewer: string, member: string): Promise<string | undefined>;
  /** The nickname the device of `user` has in the league with that name; none if not a member. */
  nicknameInTheLeague(user: string, name: string): Promise<string | undefined>;
  /** The names of the leagues the home of `user` lists. */
  leaguesOnTheHome(user: string): Promise<readonly string[]>;
  /** The nickname of the founder of the league with that name. */
  founderOfTheLeague(name: string): Promise<string | undefined>;
  /** `user` opens the link of the league of the scenario. */
  openTheLeagueLink(user: string): Promise<void>;
  /** `user` opens a link of a league that does not exist. */
  openAnUnknownLeagueLink(user: string): Promise<void>;
  /** The nicknames of the members `user` sees on the screen of the link. */
  leagueMembersSeenBy(user: string): Promise<readonly string[]>;
  /** `user` joins, from the screen of the link, with that nickname. */
  joinTheLeague(user: string, nickname: string): Promise<void>;
  /** What the screen of the link told `user`, if it refused them. */
  leagueRefusalSeenBy(user: string): Promise<LeagueRefusal | undefined>;
  /** `member` joins the league of the scenario on that day of the week of the clock (0 Monday). */
  joinTheLeagueOn(member: string, weekday: number): Promise<void>;
  /** `member` joins the league of the scenario now, from its link. */
  memberJoinsTheLeague(member: string): Promise<void>;
  /** `member` opens their league, the one of the scenario unless named. */
  openTheLeague(member: string, name?: string): Promise<void>;
  /** `member` opens the league of the scenario from its row on the home of the app. */
  openTheLeagueFromTheHome(member: string): Promise<void>;
  /** `member` opens the league of the scenario on that day of the week of the clock (0 Monday), today or after. */
  openTheLeagueOn(member: string, weekday: number): Promise<void>;
  /** What the home of the league of the scenario shows `member`; none if they are elsewhere. */
  leagueHomeSeenBy(member: string): Promise<LeagueHomeView | undefined>;
  /** `member` leaves the reveal of today's dilemma of their league, by its way back. */
  leaveTheLeagueReveal(member: string): Promise<void>;
  /**
   * `member` goes on from the reveal of today's dilemma of their league: the daily dilemma of today
   * it opens to answer, none if it leads back to the league.
   */
  goOnFromTheLeagueReveal(member: string): Promise<DailyAmbience | undefined>;
  /** `member` opens the reveal of the day that closed from the home of their league. */
  openTheClosedLeagueDay(member: string): Promise<void>;
  /** The curation team scheduled no daily dilemma for today. */
  noDailyDilemmaToday(): Promise<void>;
  /** `member` starts answering today's dilemma of their league. */
  startTheLeagueDay(member: string, name?: string): Promise<void>;
  /** The nicknames `member` is asked to predict, in order. */
  predictedInTheLeagueBy(member: string): Promise<readonly string[]>;
  /** Whether `member` is asked for their vote, or only predicts. */
  votesInTheLeague(member: string): Promise<boolean>;
  /**
   * `member` answers today's dilemma of their league, the classic one unless said: the second
   * option unless they voted, and the second predicted of everyone else, as everyone votes it.
   */
  answerTheLeagueDay(member: string, name?: string, ambience?: DailyAmbience): Promise<void>;
  /** Who `member` still has to predict today, having answered: who joined after. */
  toPredictInTheLeagueBy(member: string): Promise<readonly string[]>;
  /** `member` predicts those still to predict today: the second option, as they vote it. */
  predictWhoJoinedTheLeague(member: string): Promise<void>;
  /** The position (from 0) of the vote of `member` in the league day. */
  leagueVoteOf(member: string): Promise<number | undefined>;
  /** Whether `member` can still change their answer. */
  canChangeTheLeagueAnswer(member: string): Promise<boolean>;
  /** What `member` sees of today in their league. */
  leagueDaySeenBy(member: string): Promise<LeagueDayView | undefined>;
  /** What the member who looked last sees of the answer of `other`; null if nothing. */
  answerOfTheLeagueSeen(other: string): Promise<string | null>;
  /** `member` tells the league who is missing. */
  tellTheLeague(member: string): Promise<void>;
  /** `member` reports today's dilemma of their league: its id and its text, as the issue says them. */
  reportTheLeagueDilemma(member: string, reason: ReportReason): Promise<ReportedDilemma>;
  /** Whether `member` may still report today's dilemma of their league. */
  canReportTheLeagueDilemma(member: string): Promise<boolean>;
  /** The other members of the league of `reporter` who can tell that someone reported. */
  othersKnowingOfTheLeagueReport(reporter: string): Promise<readonly string[]>;
  /** What the share sheet `member` opened to tell the league had. */
  leagueReminderSharedBy(member: string): Promise<SharedLink | undefined>;
  /** Whether the day of the league of the scenario has closed. */
  leagueDayClosed(): Promise<boolean>;
  /** The day of the league of the scenario closes, as it does at midnight. */
  untilTheLeagueDayCloses(): Promise<void>;
  /** Whether the answer `member` gives now counts in the day of the league that closed. */
  answerCountsInTheClosedLeagueDay(member: string): Promise<boolean>;
  /**
   * The reveal of the league `member` sees (the founder's if none): of today's dilemma of that
   * ambience once answered, so far; with none said, the day before's while today's is unanswered.
   */
  revealOfTheLeagueDay(
    member?: string,
    ambience?: DailyAmbience,
  ): Promise<LeagueRevealView | undefined>;
  /** `member` has not answered for that many days. */
  inactiveInTheLeague(member: string, days: number): Promise<void>;
  /** `member` got those points that day of the week (0 Monday) in the league, with its first daily dilemma unless said. */
  pointsInTheLeague(
    member: string,
    weekday: number,
    points: number,
    ambience?: DailyAmbience,
  ): Promise<void>;
  /** The ranking of this week `member` sees. */
  weeklyRankingSeenBy(member: string): Promise<readonly RankingLineView[]>;
  /** The ranking of last week `member` sees. */
  lastWeekRankingSeenBy(member: string): Promise<readonly RankingLineView[]>;
  /** The Mentalists of last week `member` sees. */
  mentalistsOfTheWeekSeenBy(member: string): Promise<readonly string[]>;
  /**
   * The days of this week from Monday closed, with what each member voted on each: with the
   * minority, the majority or nothing, when they did not answer it; no points.
   */
  weekVotedInTheLeague(sides: Readonly<Record<string, readonly WeekSide[]>>): Promise<void>;
  /** The titles of last week `member` sees, in their order. */
  titlesOfTheWeekSeenBy(member: string): Promise<readonly WeekTitleView[]>;
  /** The clock moves until the week of the league closes, on Sunday at midnight. */
  untilTheWeekCloses(): Promise<void>;
  /** `member` shares the Mentalist of the week. */
  shareTheMentalistOfTheWeek(member: string): Promise<void>;
  /** The card of the Mentalist of the week `member` has open. */
  mentalistCardOf(member: string): Promise<MentalistCardView | undefined>;
  /** `member` leaves the league, once confirmed. */
  leaveTheLeague(member: string): Promise<void>;
  /** Whether the answer of today of `member` is kept in the league. */
  leagueAnswerKeptOf(member: string): Promise<boolean>;
  /** `founder` takes `member` out, once confirmed. */
  takeOutOfTheLeague(founder: string, member: string): Promise<void>;
  /** `founder` brings `member` back. */
  bringBackToTheLeague(founder: string, member: string): Promise<void>;
  /** `member` rests in the league, from its menu. */
  restInTheLeague(member: string): Promise<void>;
  /** Whether `member` rests in the league. */
  restsInTheLeague(member: string): Promise<boolean>;
  /** The leagues the home of `user` shows they rest in, without asking them to answer. */
  restingLeaguesOnTheHome(user: string): Promise<readonly string[]>;
  /** The league that waits for `user` today, as the daily reminder would name it; none if none does. */
  leagueWaitingFor(user: string): Promise<string | undefined>;
  /** `member`, the only one left, deletes the league, once confirmed. */
  deleteTheLeague(member: string): Promise<void>;
  /** Who can bring `member`, taken out, back, as they are told; none if nobody took them out. */
  takenOutOfTheLeagueBy(member: string): Promise<string | undefined>;
  /** Whether `member` may take members out. */
  canManageTheLeague(member: string): Promise<boolean>;
  /** What is kept of the first day of the league of the scenario; none if not kept at all. */
  keptOfTheLeagueDay(): Promise<
    { readonly answers: number; readonly points: number; readonly titles: number } | undefined
  >;
}

export type DailyAmbience = 'classic' | 'spicy';

/** The usual slots of a website the widget fits, as the scenarios name them. */
export type WidgetSize = '300 x 250' | '728 x 90';

/**
 * How a website embeds the widget: in that language, saying it is that source, in a slot of that
 * size; without them, in the language of the browser, without a source, in a 300 × 250 slot.
 */
export interface WidgetEmbedding {
  readonly language?: DilemmaLanguage;
  readonly source?: string;
  readonly size?: WidgetSize;
}

export interface WidgetView {
  /** The daily dilemma it shows; none if it says there is no daily dilemma today. */
  readonly dilemmaId: string | null;
  /** The language it shows the dilemma in; none without a dilemma. */
  readonly language: string | null;
  /** How many options it offers to choose. */
  readonly options: number;
  /** Whether it shows anything of how the world voted. */
  readonly showsTheWorld: boolean;
  /** Whether it offers to open TheLever without a dilemma. */
  readonly opensTheApp: boolean;
}

/** The classic daily dilemma the app opened from the widget, to vote. */
export interface DailyVoteFromTheWidgetView {
  readonly dilemmaId: string;
  /** The option (from 0) that comes chosen; null if none does. */
  readonly chosen: number | null;
  /** Whether what is left is to predict how the world split and vote: nothing is voted yet. */
  readonly readyToPredict: boolean;
}

export interface WidgetLayoutView {
  readonly layout: WidgetSize;
  /** Whether any of the question, its options or the brand is cut or out of the slot. */
  readonly cutsTheDilemma: boolean;
}

/** World points in the world ranking for a week: see {@link GameDriver.worldPointsOfTheWeek}. */
export interface WorldPointsSetup {
  readonly ambience: DailyAmbience;
  readonly week: 'this' | 'last';
  readonly players: readonly {
    readonly user?: string;
    readonly points: number;
    readonly nickname?: string;
  }[];
}

/** The world points of a player in a daily dilemma, as the room server keeps them. */
export interface WorldPointsView {
  readonly day: string;
  readonly ambience: DailyAmbience;
  readonly points: number;
}

/** The world ranking of an ambience, as its screen shows it. */
export interface WorldRankingView {
  /** The world rankings the screen lets the player see. */
  readonly ambiences: readonly DailyAmbience[];
  /** How many have world points this week. */
  readonly players: number;
  /** The place of the player this week, and their points; none without points in it. */
  readonly place: number | undefined;
  readonly points: number | undefined;
  /** The world nickname the player shows as, and their avatar «face/hair/colour»; null for anonymous. */
  readonly nickname: { readonly nickname: string; readonly avatar: string } | null;
  /** The first places, ties included, each with its world nickname or null for anonymous. */
  readonly first: readonly {
    readonly place: number;
    readonly points: number;
    readonly nickname: string | null;
  }[];
  /** Where the player finished last week, and of how many; null if it says nothing. */
  readonly lastWeek: { readonly place: number; readonly players: number } | null;
}

export interface DailyDilemmaView {
  readonly ambience: DailyAmbience;
  readonly dilemmaId: string;
  readonly language: string;
  readonly voted: boolean;
}

export type DailyResultView =
  | { readonly shown: false }
  | {
      readonly shown: true;
      /** How many answers the result shown counts. */
      readonly answers: number;
      readonly options: readonly number[];
      readonly yourPercentage: number;
      /** The points of the prediction of the world, as in an anonymous room. */
      readonly predictionPoints: number | null;
    };

export interface DailyCardView {
  readonly dilemmaId: string;
  readonly percentages: readonly number[];
  /** The option (from 0) marked as the vote; null if the card does not show it. */
  readonly markedOption: number | null;
  readonly thoughtLike: number | null;
  readonly warnedOfTheVote: boolean;
}

/** A notice of the daily reminder, as the device got it. */
export interface NoticeView {
  /** The daily dilemma whose question it brings, in the language of the device. */
  readonly dilemmaId: string;
  /** The league it says waits for the player, if one does. */
  readonly league: string | null;
}

/** Why the browser could not take the notices: on an iPhone, only the app on the home screen does. */
export type DailyReminderRefusal = 'not-on-the-home-screen' | 'blocked';

export interface LeagueSetup {
  readonly name: string;
  readonly founder: string;
  readonly members: readonly string[];
  /** The classic one unless said. */
  readonly dailyDilemmas?: readonly DailyAmbience[];
}

export interface SharedLink {
  readonly message: string;
  readonly link: string;
}

export type LeagueRefusal = 'nickname-taken' | 'full' | 'adults' | 'gone' | 'taken-out';

export interface LeagueDayView {
  readonly leagueName: string;
  readonly dilemmaId: string;
  readonly answered: readonly string[];
  readonly missing: readonly string[];
}

/** The home of a league, as its member sees it. */
export interface LeagueHomeView {
  /** Each daily dilemma of today, classic first, and what it offers. */
  readonly today: readonly {
    readonly ambience: DailyAmbience;
    readonly offers: 'answer' | 'predict' | 'reveal';
  }[];
  /** Whether it says that there is no daily dilemma today. */
  readonly noDailyDilemma: boolean;
  readonly ranking: readonly RankingLineView[];
  /** The Mentalists of the week that has just closed it shows. */
  readonly mentalists: readonly string[];
}

/** A daily dilemma of today a league plays, as its member sees it. */
export interface LeagueDailyDilemmaView {
  readonly ambience: DailyAmbience;
  readonly dilemmaId: string;
  /** Whether the member still has to answer it. */
  readonly yourTurn: boolean;
}

export interface LeagueRevealView {
  /** Closed at midnight; so far while the day is open. */
  readonly final: boolean;
  /** Who voted, as far as the member sees, in the order they joined. */
  readonly voted: readonly string[];
  /** Who answered and the member still has to predict to see their vote. */
  readonly locked: readonly string[];
  readonly guesses: readonly {
    readonly by: string;
    readonly about: string;
    readonly right: boolean;
  }[];
  readonly yourPoints: number | null;
  /** Whether it shows how the world voted. */
  readonly showsTheWorld: boolean;
}

/** What a member voted on a day of the league, as the titles of the week count it. */
export type WeekSide = 'minority' | 'majority' | null;

/** A title of the week: who holds it, and the fact of the first of them, how many of how many. */
export interface WeekTitleView {
  readonly title: string;
  readonly members: readonly string[];
  readonly count: number;
  readonly of: number | null;
}

export interface RankingLineView {
  readonly nickname: string;
  readonly points: number;
}

export interface MentalistCardView {
  readonly league: string;
  readonly mentalists: readonly string[];
  readonly ranking: readonly RankingLineView[];
  readonly showsVotes: boolean;
}

/** A way to play the home screen offers. */
export type WayToPlay = 'play-live' | 'send-to-the-group';

/** A game as a sender sets it up to send; the driver chooses what it does not say. */
export interface SentGameSetup {
  /** The nickname the sender plays with. */
  readonly sender: string;
  /** The nicknames of the others, in order. */
  readonly members: readonly string[];
  /** Classic unless it says. */
  readonly ambience?: Ambience;
  /** The deadline the application sends with unless it says. */
  readonly deadlineHours?: 24 | 72 | 168;
  /** Whether the sender makes it anonymous in the settings. */
  readonly anonymous?: boolean;
  /** The name the sender gives it; none unless it says. */
  readonly name?: string;
  /** How many each member predicts; what the settings come with unless it says. */
  readonly predictions?: SentGamePredictionsSetup;
}

/** How many each member of a sent game predicts (glossary, «Predicciones»). */
export type SentGamePredictionsSetup = 'everyone' | 'three-per-dilemma';

/** An ambience as the steps to send a game offer it, and why it is locked if it is. */
export interface SendAmbienceOption {
  readonly ambience: Ambience;
  readonly lockedBecause: 'too-few-people' | 'only-adults' | null;
}

/** A moment as a sent game says it: the day, from today, and the time, «16:00». */
export interface WhenView {
  readonly day: 'today' | 'tomorrow' | 'weekday' | 'date';
  readonly time: string;
}

/** What the message of a game sent to the group says, and whether its link opens it. */
export interface SentGameInvitationView {
  readonly sender: string;
  /** The name of the game, if it has one. */
  readonly name: string | null;
  readonly closes: WhenView;
  readonly adultsOnly: boolean;
  readonly leadsToTheSentGame: boolean;
}

/** What the reminder of a sent game says, and whether its link opens it. */
export interface SentGameReminderView {
  /** By their nicknames, in their order. */
  readonly missing: readonly string[];
  readonly saysWhenItCloses: boolean;
  readonly leadsToTheSentGame: boolean;
}

/** A player of a game that has ended, and whether they have left the room. */
export interface PlayerAtTheEndView extends PlayerView {
  readonly left: boolean;
}

/** The game for tomorrow of a room, as the end of its game shows it once sent. */
export interface GameForTomorrowView {
  readonly sender: string;
  /** Whether it says it was the player themselves who sent it. */
  readonly sentByThem: boolean;
}

/** A sent game as kept: what it plays and until when. */
export interface SentGameKept {
  readonly ambience: Ambience | 'custom';
  /** Where the dilemma of each round comes from, in order. */
  readonly origins: readonly DilemmaOrigin[];
  /** The ids of its dilemmas, in order. */
  readonly dilemmas: readonly string[];
  readonly deadlineHours: number;
}

/** What the product analytics counted of the sent games of a device. */
export interface SentGamesCounted {
  /** Of each game it sent, whether it comes from a room. */
  readonly fromRoom: readonly boolean[];
  /** How many times it shared the link of a game with its message. */
  readonly invitationsShared: number;
}

/** A member of a sent game as kept. */
export interface SentMemberKept {
  readonly nickname: string;
  /** Face, hair and colour, as one text, as `PlayerView` writes them. */
  readonly avatar: string;
  readonly claimed: boolean;
}

/** A member of a sent game as the screen to choose a nickname shows them. */
export interface SentMemberView {
  readonly nickname: string;
  /** Face, hair and colour, as one text, as `PlayerView` writes them. */
  readonly avatar: string;
  readonly claimable: boolean;
}

/** A sent game as the home lists it: who sent it and where the member stands. */
export interface SentGameOnTheHome {
  readonly sender: string;
  readonly state: 'your-turn' | 'result' | 'waiting';
  readonly dilemmasLeft: number;
  readonly dilemmaCount: number;
  /** The nicknames of the other members still to finish, in their order. */
  readonly waitingFor: readonly string[];
}

/** Why the link of a sent game does not let a device in. */
export type SentGameRefusal = 'gone' | 'taken' | 'adults';

/** The dilemma of a sent game a member answers. */
export interface SentDilemmaView {
  /** From 1. */
  readonly position: number;
  /** The text of the option chosen on it; null if none is. */
  readonly chosen: string | null;
}

/** What a member saw going through the result of a sent game. */
export interface SentResultView {
  /** Each reveal, in order: whether it offered to react, and whether it waited for anyone. */
  readonly reveals: readonly {
    readonly position: number;
    readonly reactions: boolean;
    readonly waitsForOthers: boolean;
  }[];
  /** Whether it went through the screens of the results after the reveals. */
  readonly results: boolean;
  /** The names of the titles the results showed. */
  readonly titles: readonly string[];
  /** Whether the end said when the result is deleted. */
  readonly saysWhenItIsDeleted: boolean;
}

/** Where a device is on the steps to send a game, and what is written on them. */
export interface SendScreenView {
  readonly step: 'who' | 'ambience' | 'settings' | 'sent';
  /** The nickname of the sender. */
  readonly sender: string;
  /** The nicknames of the others, in order. */
  readonly members: readonly string[];
}

/** The code for requests by email, as a screen shows it and as the room server keeps it. */
export interface RequestCodeView {
  readonly shown: string | undefined;
  readonly kept: string | undefined;
}

/** Where a first visit came from: the parameters of the link the app opened with. */
export interface VisitOriginView {
  readonly source: string | null;
  readonly campaign: string | null;
  readonly content: string | null;
}

/** What the visitor sees of the world result of a dilemma after voting it alone. */
export interface WorldResultView {
  /** Whether it says there are still too few answers to show it. */
  readonly tooFewAnswers: boolean;
  /** The percentages it shows, as the screen writes them. */
  readonly figures: readonly string[];
}

/** What a visitor sees on the public page of a dilemma. */
/** How TheLever is funded, as the settings of the app tell it. */
export interface FundingView {
  readonly ads: boolean;
  /** That the games of who gives the research consent are used for research. */
  readonly research: boolean;
  /** That the data of who gives the commercial licence consent are licensed to companies that pay. */
  readonly licence: boolean;
  /** That one can donate, and that it gives no advantage in the game. */
  readonly donationWithoutAdvantage: boolean;
  /** Where the way to donate leads, outside the app. */
  readonly donationPage: string | undefined;
}

/** What the credits of the settings show and link to. */
/** «Contact and reports» of the settings, as the screen shows it. */
export interface ContactView {
  readonly email: string;
  /** The text that says what the email is for and the languages it is answered in. */
  readonly text: string;
  /** Where the link to the web form of illegal content leads. */
  readonly form: string | undefined;
}

export interface CreditsView {
  /** The licence notices of the third-party libraries, by the name of each one. */
  readonly notices: readonly string[];
  readonly creditsDiceBear: boolean;
  /** Where its link to the source code leads. */
  readonly sourceCode: string | undefined;
}

/** Where a page of the public web links to the donation page. */
export interface DonationLinks {
  readonly inTheFooter: boolean;
  /** In a block of its own just before the footer, as the home has it. */
  readonly beforeTheFooter: boolean;
  /** In a line after the arguments, as the page of a dilemma has it. */
  readonly afterTheArguments: boolean;
}

export interface PublicPageView {
  readonly language: DilemmaLanguage;
  /** What a chat shows of the link of the page: its title, its description and its image. */
  readonly preview: {
    readonly title: string;
    readonly description: string;
    readonly image: string;
  };
  readonly text: string;
  readonly options: readonly string[];
  /** For and against each option, in the order of the options; none without reviewed arguments. */
  readonly arguments: readonly { readonly for: string; readonly against: string }[];
  /** Who created it, if the page said it. */
  readonly author?: string;
  /** How the world voted, if the page said it. */
  readonly worldResult?: string;
  /** The languages of the other versions it links to. */
  readonly otherLanguages: readonly DilemmaLanguage[];
  /** Whether search engines may index it. */
  readonly indexable: boolean;
}

/** A game of the history, as the device shows it (glossary, «Historial»). */
export interface HistoryGameView {
  /** The day it was played, as YYYY-MM-DD. */
  readonly day: string;
  /** How many played it, which names the room. */
  readonly players: number;
  /** The nickname of the host, if the history shows it. */
  readonly host: string | null;
  /** The position of the player in its ranking, from 1. */
  readonly position: number;
  /** Each player in the ranking, null for whoever deleted their data, shown as «Player». */
  readonly ranking: readonly { readonly nickname: string | null; readonly position: number }[];
  readonly dilemmas: readonly HistoryDilemmaView[];
}

/** A dilemma of a game of the history. */
export interface HistoryDilemmaView {
  /** The texts of its options, in order. */
  readonly options: readonly string[];
  /** The text of the option the player voted; null if they did not vote it. */
  readonly vote: string | null;
  /** How many voted each option, in the order of the options; none in an anonymous room. */
  readonly split: readonly number[] | undefined;
  /** The nicknames of the others whose vote it shows. */
  readonly votesOf: readonly string[];
}

/** What the sign-in says the email of an account is used for. */
export type EmailUse = 'sign-in' | 'data-notices' | 'data-requests' | 'moderation-decisions';

/** What «Entra o crea tu cuenta» tells about the email. */
export interface EmailUseView {
  readonly uses: readonly EmailUse[];
  /** Whether it says it is used for news or advertising only with the player's permission. */
  readonly newsOnlyWithPermission: boolean;
}

/** Where the player was asked for feedback: at the end of a game, or at the daily result. */
export type FeedbackOfferMoment = 'game-end' | 'daily-result';

/** The dilemma a shared link is of. */
export interface LinkedDilemmaView {
  readonly dilemmaId: string;
  readonly name: string | undefined;
  /** Its question as anyone reads it, with the gap "someone in the group" in words. */
  readonly text: string;
}

/** The card of the result of a dilemma voted alone, as it says it to who cannot see it. */
export interface WorldCardView {
  /** The name of the dilemma, on top. */
  readonly name: string;
  readonly percentages: readonly number[];
}

/** What a player gets to send another group when they share TheLever. */
export interface SharedMessage {
  readonly text: string;
  readonly link: string;
}

/** What the team keeps of a feedback. */
export interface FeedbackView {
  readonly rating: number;
  /** As the glossary names them, in the order of the list. */
  readonly improvements: readonly string[];
  readonly comment: string | null;
  readonly moment: FeedbackOfferMoment | 'settings';
}

/** What the player gives on the feedback sheet. */
export interface GivenFeedbackView {
  readonly rating: number;
  /** As the glossary names them: `other` opens the comment on the sheet. */
  readonly improvements: readonly string[];
  readonly comment: string | null;
}

/** Feedback as a device sends it, whatever its screen lets the player do. */
export interface SentFeedbackView {
  readonly rating: number | null;
  readonly improvements: readonly string[];
  readonly comment: string | null;
}

/** What opening a sign-in link told the player. */
export type SignInOutcomeView =
  | { readonly kind: 'created' | 'signed-in'; readonly email: string }
  | { readonly kind: 'expired' | 'email-needed' | 'failed' };

/** The wait for the sign-in link. */
export interface SignInWaitView {
  /** The email it says the link was sent to. */
  readonly sentTo: string;
  /** How many seconds it still asks to wait before sending it again; none once it can. */
  readonly resendInSeconds: number | undefined;
}

/** The places of the app the scenarios open the sign-in from. */
export type AppPlace = 'home' | 'end-of-the-game' | 'settings' | 'history';
