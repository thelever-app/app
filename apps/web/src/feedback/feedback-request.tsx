import type { AmbienceOrCustomDto, FeedbackOfferMomentDto } from '@thelever-app/protocol';
import { useEffect, useRef, useState } from 'react';
import { useRoomApi } from '../room/room-api-context.tsx';
import { FeedbackSheet } from './feedback-sheet.tsx';
import {
  feedbackDueAfter,
  rememberFeedbackAsked,
  rememberFinishedExperience,
} from './feedback-request-state.ts';

interface FeedbackRequestProps {
  /** The experience the screen ends, a game or a daily dilemma: the key of the element too. */
  readonly experience: string;
  readonly moment: FeedbackOfferMomentDto;
  readonly ambience: AmbienceOrCustomDto | null;
  /** Whether the screen makes another offer: then the request waits for another experience. */
  readonly waits: boolean;
}

/**
 * Where an experience ends, the request for feedback, once on the device, from the second
 * experience it finished on, when the screen makes no other offer. Rendered with the experience as
 * its key, so each one decides once.
 */
export function FeedbackRequest({ experience, moment, ambience, waits }: FeedbackRequestProps) {
  const [asking, setAsking] = useState(() => !waits && feedbackDueAfter(experience));
  const remembered = useRef(false);
  useEffect(() => {
    if (remembered.current) return;
    remembered.current = true;
    rememberFinishedExperience(experience);
    if (asking) rememberFeedbackAsked();
  }, [asking, experience]);
  if (!asking) return null;
  return <AskedFeedback moment={moment} ambience={ambience} onClose={() => setAsking(false)} />;
}

/** The sheet of the request, which the product analytics counts once it shows. */
function AskedFeedback({
  moment,
  ambience,
  onClose,
}: {
  readonly moment: FeedbackOfferMomentDto;
  readonly ambience: AmbienceOrCustomDto | null;
  readonly onClose: () => void;
}) {
  const api = useRoomApi();
  const counted = useRef(false);
  useEffect(() => {
    if (counted.current) return;
    counted.current = true;
    api.feedbackOffered(moment).catch(() => undefined);
  }, [api, moment]);
  return <FeedbackSheet moment={moment} ambience={ambience} onClose={onClose} />;
}
