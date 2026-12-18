import {
  type AmbienceDto,
  type AmbienceOrCustomDto,
  type AvatarDto,
  type LanguageDto,
  MAXIMUM_MEMBERS,
  MINIMUM_PLAYERS,
  VARIANT_OF_AMBIENCE,
} from '@thelever-app/protocol';

/** Where the sender is: who plays, the ambience, the settings, and the game once sent. */
export type SendStep = 'who' | 'ambience' | 'settings' | 'sent';

export interface SendWizard {
  readonly step: SendStep;
  /** The name the sender gives the game, if any: blank, it is «Partida de Ana». */
  readonly name: string;
  readonly nickname: string;
  readonly avatar: AvatarDto;
  /** The nicknames of the others, in the order the sender wrote them. */
  readonly members: readonly string[];
  /** The nickname being written, before adding it. */
  readonly draft: string;
  readonly ambience: AmbienceDto | undefined;
  /** Another game to the same group, from the end of a sent game. */
  readonly fromAnother: boolean;
  /** The dilemma of a result the sender sends to a group, which the first round plays; none else. */
  readonly dilemma: ResultDilemma | undefined;
  /** Once sent: its link, when it closes and what it plays. */
  readonly sent: Sent | undefined;
}

/**
 * A dilemma sent to a group: of a result, the daily dilemma or one of a room or a sent game; one of
 * the catalog, or of the sender, from its page.
 */
export interface ResultDilemma {
  readonly dilemmaId: string;
  readonly text: string;
  readonly from: 'daily' | 'room' | 'sent-game' | 'catalog' | 'my-dilemmas';
  /** The language it was read in, when it may not be that of the device: the game plays in it. */
  readonly language?: LanguageDto;
}

/** A game once sent. */
export interface Sent {
  readonly sentGameId: string;
  readonly deadlineAt: string;
  /** The ambience it plays, or custom once the sender changed what it sets. */
  readonly ambience: AmbienceOrCustomDto;
  readonly dilemmaCount: number;
}

export type SendAction =
  | { readonly type: 'name'; readonly name: string }
  | { readonly type: 'nickname'; readonly nickname: string }
  | { readonly type: 'avatar'; readonly avatar: AvatarDto }
  | { readonly type: 'draft'; readonly draft: string }
  | { readonly type: 'add' }
  | { readonly type: 'remove'; readonly nickname: string }
  | { readonly type: 'ambience'; readonly ambience: AmbienceDto }
  | { readonly type: 'next' }
  | { readonly type: 'back' }
  /** Straight to a step, as the history of the browser takes it there: forward only as far as the steps let it. */
  | { readonly type: 'to'; readonly step: Exclude<SendStep, 'sent'> }
  | ({ readonly type: 'sent' } & Sent);

/** Nicknames are told apart without their spaces at the ends and their case. */
function sameNickname(one: string, other: string): boolean {
  return one.trim().toLocaleLowerCase() === other.trim().toLocaleLowerCase();
}

/**
 * Why the nickname written cannot be added, to say it under the field: it is in the group already,
 * the sender's or another's, or the group has no room left. None while nothing is written.
 */
export function cannotAdd({
  nickname,
  members,
  draft,
}: SendWizard): 'repeated' | 'full' | undefined {
  const written = draft.trim();
  if (written === '') return undefined;
  if (sameNickname(written, nickname) || members.some((member) => sameNickname(member, written))) {
    return 'repeated';
  }
  return members.length < MAXIMUM_MEMBERS - 1 ? undefined : 'full';
}

/** Whether the nickname written can be added: new, not the sender's, and with room for it. */
export function canAdd(wizard: SendWizard): boolean {
  return wizard.draft.trim() !== '' && cannotAdd(wizard) === undefined;
}

/** How many play: the sender and the others. */
export function peopleOf({ members }: Pick<SendWizard, 'members'>): number {
  return members.length + 1;
}

/** Whether the ambience can be played by that many people: an anonymous one needs three. */
export function fitsPeople(ambience: AmbienceDto, people: number): boolean {
  return people >= MINIMUM_PLAYERS[VARIANT_OF_AMBIENCE[ambience]];
}

/**
 * What the first step still misses before going on; none once nothing is missing. A nickname
 * written that can be added counts, as going on adds it.
 */
export function missingWho(wizard: SendWizard): 'nickname' | 'member' | undefined {
  if (wizard.nickname.trim() === '') return 'nickname';
  if (wizard.members.length === 0 && !canAdd(wizard)) return 'member';
  return undefined;
}

export function startWizard(start: {
  readonly nickname: string;
  readonly avatar: AvatarDto;
  readonly members?: readonly string[];
  readonly fromAnother?: boolean;
  /** The ambience the result was played in, and its dilemma. */
  readonly ambience?: AmbienceDto;
  readonly dilemma?: ResultDilemma;
}): SendWizard {
  return {
    step: 'who',
    name: '',
    nickname: start.nickname,
    avatar: start.avatar,
    members: start.members ?? [],
    draft: '',
    ambience: start.ambience,
    fromAnother: start.fromAnother ?? false,
    dilemma: start.dilemma,
    sent: undefined,
  };
}

/**
 * The three steps to send a game: who plays, the ambience and the settings. An ambience the group
 * is too small for is let go on the way back to it; once sent, nothing changes any more.
 */
export function sendWizard(state: SendWizard, action: SendAction): SendWizard {
  if (state.step === 'sent') return state;
  switch (action.type) {
    case 'name':
      return { ...state, name: action.name };
    case 'nickname':
      return { ...state, nickname: action.nickname };
    case 'avatar':
      return { ...state, avatar: action.avatar };
    case 'draft':
      return { ...state, draft: action.draft };
    case 'add':
      return canAdd(state)
        ? { ...state, members: [...state.members, state.draft.trim()], draft: '' }
        : state;
    case 'remove':
      return { ...state, members: state.members.filter((member) => member !== action.nickname) };
    case 'ambience':
      return fitsPeople(action.ambience, peopleOf(state))
        ? { ...state, ambience: action.ambience }
        : state;
    case 'next':
      if (state.step === 'who' && missingWho(state) === undefined) {
        // The nickname written goes in as «Añadir» would take it; one that cannot was told so.
        const added = { ...sendWizard(state, { type: 'add' }), draft: '' };
        const fits = added.ambience && fitsPeople(added.ambience, peopleOf(added));
        return { ...added, step: 'ambience', ambience: fits ? added.ambience : undefined };
      }
      if (state.step === 'ambience' && state.ambience !== undefined) {
        return { ...state, step: 'settings' };
      }
      return state;
    case 'back':
      return state.step === 'settings'
        ? { ...state, step: 'ambience' }
        : state.step === 'ambience'
          ? { ...state, step: 'who' }
          : state;
    case 'to': {
      const order: readonly SendStep[] = ['who', 'ambience', 'settings'];
      const target = order.indexOf(action.step);
      let reached = state;
      while (order.indexOf(reached.step) > target) reached = sendWizard(reached, { type: 'back' });
      while (order.indexOf(reached.step) < target) {
        const next = sendWizard(reached, { type: 'next' });
        if (next.step === reached.step) break;
        reached = next;
      }
      return reached;
    }
    case 'sent':
      return {
        ...state,
        step: 'sent',
        sent: {
          sentGameId: action.sentGameId,
          deadlineAt: action.deadlineAt,
          ambience: action.ambience,
          dilemmaCount: action.dilemmaCount,
        },
      };
  }
}
