import type { LeagueDayRepository } from '../ports/league-day-repository.port.ts';
import type { LeagueRepository } from '../ports/league-repository.port.ts';

/** What the leagues keep of a player: each league they are in, and what they answered and got. */
export interface LeaguesData {
  readonly leagues: readonly {
    readonly name: string;
    /** The daily dilemmas it plays. */
    readonly dailyDilemmas: readonly ('classic' | 'spicy')[];
    readonly nickname: string;
    readonly avatar: { readonly face: string; readonly color: string };
    readonly founder: boolean;
    readonly takenOut: boolean;
    readonly joinedAt: string;
    readonly days: readonly {
      readonly day: string;
      /** The ambience of the daily dilemma of that day it was. */
      readonly ambience: 'classic' | 'spicy';
      readonly vote: string | null;
      readonly votePredictions: readonly { readonly nickname: string; readonly vote: string }[];
      readonly points: number | null;
    }[];
  }[];
}

/** The data of a player in the leagues, for them to download; undefined if they are in none. */
export class ExportLeaguesUseCase {
  readonly #leagues: LeagueRepository;
  readonly #days: LeagueDayRepository;

  constructor(leagues: LeagueRepository, days: LeagueDayRepository) {
    this.#leagues = leagues;
    this.#days = days;
  }

  async execute(identity: string): Promise<LeaguesData | undefined> {
    const exported: LeaguesData['leagues'][number][] = [];
    for (const leagueId of await this.#leagues.findIdsWith(identity)) {
      const league = await this.#leagues.findById(leagueId);
      const snapshot = league?.toSnapshot();
      const member = snapshot?.members.find((candidate) => candidate.identity === identity);
      if (!league || !snapshot || !member) continue;
      const nicknames = new Map(snapshot.members.map(({ id, nickname }) => [id, nickname]));
      const days = await this.#days.findBetween(league.id, '0000-01-01', '9999-12-31');
      exported.push({
        name: league.name,
        dailyDilemmas: league.dailyDilemmas,
        nickname: member.nickname,
        avatar: member.avatar,
        founder: league.founderId === member.id,
        takenOut: member.takenOut,
        joinedAt: member.joinedAt.toISOString(),
        days: days.flatMap((day) => {
          const answer = day.answerOf(member.id);
          const points = day.points?.get(member.id) ?? null;
          if (!answer && points === null) return [];
          return [
            {
              day: day.day,
              ambience: day.ambience,
              vote: answer?.vote ?? null,
              votePredictions: (answer?.votePredictions ?? []).map(({ playerId, vote }) => ({
                nickname: nicknames.get(playerId) ?? playerId,
                vote,
              })),
              points,
            },
          ];
        }),
      });
    }
    return exported.length === 0 ? undefined : { leagues: exported };
  }
}
