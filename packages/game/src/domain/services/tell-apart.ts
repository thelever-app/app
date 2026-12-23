import { MAXIMUM_NICKNAME_LENGTH, NicknameVO } from '../vos/nickname.vo.ts';

/**
 * The nicknames of a group where nobody shares theirs: whoever has one someone before them has goes
 * by it with the next number nobody has, as «Luis 2».
 */
export function tellApart(nicknames: readonly string[]): string[] {
  const written = nicknames.map((nickname) => new NicknameVO(nickname));
  const taken: NicknameVO[] = [];
  return written.map((nickname) => {
    let own = nickname;
    for (let number = 2; taken.some((other) => other.sameAs(own)); number += 1) {
      const candidate = numbered(nickname, number);
      // One someone wrote as theirs stays theirs, wherever they are in the group.
      if (!written.some((other) => other.sameAs(candidate))) own = candidate;
    }
    taken.push(own);
    return own.value;
  });
}

/** Whether someone called `nickname` goes by `own`: as it is, or with the number that tells them apart. */
export function goesBy(own: NicknameVO, nickname: NicknameVO): boolean {
  if (own.sameAs(nickname)) return true;
  const number = / (\d+)$/.exec(own.value)?.[1];
  return number !== undefined && own.sameAs(numbered(nickname, Number(number)));
}

/** The nickname with a number after it, cut where both would be longer than a nickname can be. */
function numbered({ value }: NicknameVO, number: number): NicknameVO {
  const suffix = ` ${number}`;
  const letters = [...value];
  while (letters.join('').length + suffix.length > MAXIMUM_NICKNAME_LENGTH) letters.pop();
  return new NicknameVO(`${letters.join('').trimEnd()}${suffix}`);
}
