import { useTranslation } from 'react-i18next';
import { RefusalScreen } from '../components/refusal-screen.tsx';

/** Why the player cannot enter the room they tried. */
export type JoinRefusalCode =
  | 'room-code-not-found'
  | 'room-full'
  | 'player-expelled'
  | 'room-not-found'
  | 'adults-only-room'
  | 'dilemma-only-for-adults';

const REFUSALS: readonly string[] = [
  'room-code-not-found',
  'room-full',
  'player-expelled',
  'room-not-found',
  'adults-only-room',
  'dilemma-only-for-adults',
] satisfies readonly JoinRefusalCode[];

/** Whether the code the room server answered with is one of the refusals this screen explains. */
export function isJoinRefusal(code: string | undefined): code is JoinRefusalCode {
  return code !== undefined && REFUSALS.includes(code);
}

interface JoinRefusalProps {
  readonly code: JoinRefusalCode;
  /** Try another code, or back to the start: the only way on. */
  readonly onAction: () => void;
}

/** The player does not enter the room: what happened, and the way on. */
export function JoinRefusal({ code, onAction }: JoinRefusalProps) {
  const { t } = useTranslation();
  return (
    <RefusalScreen
      onBack={onAction}
      backLabel={t('home.back')}
      title={t(`joinRefusal.${code}.title`)}
      text={t(`joinRefusal.${code}.text`)}
      action={{ label: t(`joinRefusal.${code}.action`), onClick: onAction }}
    />
  );
}
