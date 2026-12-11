import type { Randomness } from '../domain/ports/randomness.port.ts';
import { RequestCodeVO } from '../domain/vos/request-code.vo.ts';
import { RequestCodeUnavailableError } from './errors/request-code-unavailable.error.ts';
import type { FirstAccessRepository } from './ports/first-access-repository.port.ts';

/** With 2^60 codes, ten taken in a row means something is wrong, not bad luck. */
const CODE_ATTEMPTS = 10;

/** A code for requests by email that no other identity has. */
export async function freeRequestCode(
  repository: FirstAccessRepository,
  randomness: Randomness,
): Promise<RequestCodeVO> {
  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
    const code = RequestCodeVO.generate(randomness);
    if (!(await repository.findByRequestCode(code.value))) return code;
  }
  throw new RequestCodeUnavailableError();
}
