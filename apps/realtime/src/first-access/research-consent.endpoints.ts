import type {
  AnswerResearchQuestionUseCase,
  ShowResearchReminderUseCase,
} from '@thelever-app/consent';
import type { FirstAccessGate } from '@thelever-app/integrations/first-access';
import { AnswerResearchQuestionRequestDto, FirstAccessResponseDto } from '@thelever-app/protocol';
import type { Request, Response } from 'express';
import { identityOf } from '../http/authentication.ts';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import { parseBody } from '../http/parse-body.ts';
import type { RunCommand } from '../rooms/run-command.ts';

/**
 * POST /research-consent: an adult continues from the research question with its checkboxes as
 * they are, the first time or from the settings. The commercial licence consent is not taken from
 * a browser that sends Global Privacy Control, as its header or the page tells.
 */
export class AnswerResearchQuestionEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/research-consent';
  readonly authenticated = true;
  readonly #answerResearchQuestion: AnswerResearchQuestionUseCase;
  readonly #gate: FirstAccessGate;
  readonly #runCommand: RunCommand;

  constructor(
    answerResearchQuestion: AnswerResearchQuestionUseCase,
    gate: FirstAccessGate,
    runCommand: RunCommand,
  ) {
    this.#answerResearchQuestion = answerResearchQuestion;
    this.#gate = gate;
    this.#runCommand = runCommand;
  }

  async handle(req: Request, res: Response): Promise<void> {
    const identity = identityOf(res);
    const { globalPrivacyControl, ...answer } = parseBody(
      AnswerResearchQuestionRequestDto,
      req.body,
    );
    await this.#runCommand(() =>
      this.#answerResearchQuestion.execute({
        identity,
        ...answer,
        globalPrivacyControl: globalPrivacyControl || req.get('Sec-GPC') === '1',
      }),
    );
    res.json(FirstAccessResponseDto.parse(await this.#gate.statusOf(identity)));
  }
}

/**
 * POST /research-consent/reminder: the end of a game showed the reminder of the research consent,
 * which is shown once.
 */
export class ShowResearchReminderEndpoint implements HttpEndpoint {
  readonly method = 'post';
  readonly path = '/research-consent/reminder';
  readonly authenticated = true;
  readonly #showResearchReminder: ShowResearchReminderUseCase;
  readonly #gate: FirstAccessGate;
  readonly #runCommand: RunCommand;

  constructor(
    showResearchReminder: ShowResearchReminderUseCase,
    gate: FirstAccessGate,
    runCommand: RunCommand,
  ) {
    this.#showResearchReminder = showResearchReminder;
    this.#gate = gate;
    this.#runCommand = runCommand;
  }

  async handle(_req: Request, res: Response): Promise<void> {
    const identity = identityOf(res);
    await this.#runCommand(() => this.#showResearchReminder.execute(identity));
    res.json(FirstAccessResponseDto.parse(await this.#gate.statusOf(identity)));
  }
}
