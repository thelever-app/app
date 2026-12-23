import type { AvatarDto, ReportReasonDto, SentGameDto } from '@thelever-app/protocol';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { SelfPlayerIdProvider } from '../components/self-player.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import type { AnswerDraft } from '../room/room-provider.tsx';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { useAccessGate } from '../screens/use-access-gate.tsx';
import { AnswerNotSaved } from '../components/answer-not-saved.tsx';
import { FailedNotice } from '../components/failed-notice.tsx';
import { ScreenNote } from '../components/screen-note.tsx';
import { GameMenu } from '../game/game-menu.tsx';
import screen from '../screens/screen.module.css';
import type { SendAnother, SendDilemma } from './send-screen.tsx';
import {
  FinishedScreen,
  LastScreen,
  SentGameFailed,
  SentGameRefusal,
  SentPlayScreen,
  SittingOutScreen,
  WhoAreYouScreen,
} from './sent-game-play.tsx';
import { SEND_PATH, sentGameLink } from './sent-game-paths.ts';
import { SentGameResult } from './sent-game-result.tsx';
import { CloseNowDialog, ManageSheet, TakeOutDialog } from './manage-sheet.tsx';
import { closingOf, eyebrowOf, SentStatusHeader } from './sent-status.tsx';
import { type ClaimedSentGame, isClaimed } from './sent-game-view.ts';
import { shareWithLink, wasShared } from './share-sent-game.ts';
import { serverClock, whenOf } from './when.ts';
import { useGoHome } from '../navigation/app-history.ts';

/** How often the screen asks again while it waits for the others. */
const REFRESH_MS = 30_000;

/** What the sender is about to confirm from «Gestionar la partida». */
type Managing =
  | { readonly kind: 'take-out'; readonly member: SentGameDto['members'][number] }
  | { readonly kind: 'close-now' };

type Load =
  | { readonly status: 'loading' }
  | { readonly status: 'loaded'; readonly game: SentGameDto; readonly now: () => Date }
  | { readonly status: 'failed'; readonly code: string | undefined };

/**
 * /sent/:sentGameId: the link of a sent game, the only key to it. The device chooses its nickname
 * once, or goes straight in with the one kept for it if it played in the room the game comes from,
 * answers each dilemma at its own pace, waits for the others, and sees the result once the
 * game closes. It asks for the game again when it comes back to the screen, and every half minute.
 */
export function SentGameScreen() {
  const { sentGameId = '' } = useParams();
  const api = useRoomApi();
  const navigate = useNavigate();
  const goHome = useGoHome();
  const { t, i18n } = useTranslation();
  const language = deviceLanguage(i18n);
  const { withAccess, accessCodeScreen } = useAccessGate();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [claimedMeanwhile, setClaimedMeanwhile] = useState(false);
  // While the member changes their answers: the positions they answered, and where they are.
  const [changing, setChanging] = useState<number | undefined>(undefined);
  // The member's own answer closed the game: they tell the group before seeing it.
  const [closedIt, setClosedIt] = useState(false);
  const [failedAnswer, setFailedAnswer] = useState(0);
  // What the server did not take, said over the screen until the member closes it.
  const [failed, setFailed] = useState<'answer' | 'action' | undefined>(undefined);
  // The sender manages the game: the sheet, and then what they confirm on it.
  const [managing, setManaging] = useState(false);
  const [confirming, setConfirming] = useState<Managing>();

  // Tried once for each game: if the nickname kept for the device could not be claimed, the player
  // chooses. Whoever refreshes meanwhile waits for it.
  const claimingKept = useRef<{ readonly sentGameId: string; readonly done: Promise<void> }>(null);
  // The game, once the device has claimed the nickname kept for it, which it played with in a room.
  const openGame = useCallback(async (): Promise<SentGameDto> => {
    const opened = await api.sentGame(sentGameId, language);
    const kept = opened.members.find(({ memberId }) => memberId === opened.keptForYou);
    if (!kept) return opened;
    if (claimingKept.current?.sentGameId !== sentGameId) {
      claimingKept.current = {
        sentGameId,
        done: api.claimNickname(sentGameId, kept.memberId, kept.avatar).catch(() => undefined),
      };
    }
    await claimingKept.current.done;
    return api.sentGame(sentGameId, language);
  }, [api, sentGameId, language]);
  // What the server says of the game now, as the screen shows it; nothing while it asks the access code.
  const fetchLoad = useCallback(
    (): Promise<Load | undefined> =>
      withAccess(openGame).then(
        (game) => game && { status: 'loaded', game, now: serverClock(game.serverTime) },
        (failure: unknown) => ({
          status: 'failed',
          code: failure instanceof RoomApiError ? failure.code : undefined,
        }),
      ),
    [openGame, withAccess],
  );
  const refresh = useCallback(
    () =>
      fetchLoad().then((loaded) => {
        if (loaded) setLoad(loaded);
        return loaded?.status === 'loaded' ? loaded.game : undefined;
      }),
    [fetchLoad],
  );

  useEffect(() => {
    let active = true;
    const again = () => {
      if (document.visibilityState !== 'visible') return;
      void fetchLoad().then((loaded) => {
        if (active && loaded) setLoad(loaded);
      });
    };
    again();
    document.addEventListener('visibilitychange', again);
    const every = setInterval(again, REFRESH_MS);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', again);
      clearInterval(every);
    };
  }, [fetchLoad]);

  const home = () => goHome();
  const link = sentGameLink(sentGameId);

  if (accessCodeScreen) return accessCodeScreen;
  if (load.status === 'loading') {
    return (
      <div className={screen.screen}>
        <ScreenNote role="status">{t('sentGame.loading')}</ScreenNote>
      </div>
    );
  }
  if (load.status === 'failed') {
    if (load.code === 'sent-game-not-found') return <SentGameRefusal reason="gone" onHome={home} />;
    if (load.code === 'adults-only-sent-game') {
      return <SentGameRefusal reason="adults" onHome={home} />;
    }
    return <SentGameFailed onHome={home} onRetry={() => void refresh()} />;
  }

  const { game, now } = load;
  const when = (at: string | null) => (at ? whenOf(new Date(at), now(), t, i18n.language) : '');

  if (!isClaimed(game)) {
    if (game.members.every(({ claimed }) => claimed)) {
      return <SentGameRefusal reason="taken" onHome={home} />;
    }
    return (
      <WhoAreYouScreen
        game={game}
        claimedMeanwhile={claimedMeanwhile}
        onHome={home}
        onClaim={async (memberId, avatar) => {
          try {
            await withAccess(() => api.claimNickname(sentGameId, memberId, avatar));
            setClaimedMeanwhile(false);
          } catch (failure) {
            setClaimedMeanwhile(
              failure instanceof RoomApiError && failure.code === 'member-claimed',
            );
          }
          await refresh();
        }}
      />
    );
  }

  const you = game.members.find(({ memberId }) => memberId === game.you.memberId)!;
  const share = (text: string, what?: 'reminder' | 'result') =>
    shareWithLink(text, link).then((shared) => {
      if (what && wasShared(shared)) {
        void api.shareSentGame(sentGameId, what).catch(() => undefined);
      }
      return shared;
    });
  const shareLink = () => share(t('sentGame.share.result', { sender: game.sender.nickname }));
  const invite = () => {
    const missing = game.members
      .filter(({ finished }) => !finished)
      .map(({ nickname }) => nickname);
    return share(
      t('sentGame.share.reminder', {
        count: missing.length,
        names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(missing),
        sender: game.sender.nickname,
        when: when(game.deadlineAt),
      }),
      'reminder',
    );
  };
  const failing = () => setFailed('action');
  // The screen thanks once it is sent; a failure is said here instead.
  const report = (dilemmaId: string, reason: ReportReasonDto, comment: string) =>
    api
      .reportSentDilemma(sentGameId, {
        dilemmaId,
        reason,
        language,
        ...(comment.trim() && { comment: comment.trim() }),
      })
      .catch((error: unknown) => {
        failing();
        throw error;
      });
  const isSender = game.you.memberId === game.sender.memberId;
  const manage = isSender && !game.closed ? () => setManaging(true) : undefined;
  const statusHeader = (
    <SentStatusHeader
      eyebrow={eyebrowOf(
        {
          name: game.name,
          sender: game.sender.nickname,
          ambience: game.settings.ambience,
          dilemmaCount: game.dilemmaCount,
        },
        t,
      )}
      closing={
        game.closed ? undefined : closingOf(new Date(game.deadlineAt), now(), t, i18n.language)
      }
      onHome={home}
      menu={<GameMenu onShareLink={shareLink} onManage={manage} onHome={home} />}
    />
  );
  const afterClosing = (after: SentGameDto | undefined) => {
    if (after?.closed) setClosedIt(true);
  };
  const confirm = (confirmed: Managing) => {
    if (confirmed.kind === 'take-out') {
      void api
        .takeOut(sentGameId, confirmed.member.memberId)
        .catch(failing)
        .then(refresh)
        .then(afterClosing);
    } else if (confirmed.kind === 'close-now') {
      void api.closeNow(sentGameId).catch(failing).then(refresh).then(afterClosing);
    }
  };

  let content;
  if (game.closed && closedIt) {
    content = (
      <LastScreen
        header={statusHeader}
        game={game}
        onSee={() => setClosedIt(false)}
        onNotify={() =>
          void share(t('sentGame.share.result', { sender: game.sender.nickname }), 'result')
        }
      />
    );
  } else if (game.closed) {
    content = (
      <SentGameResult
        game={game}
        deletion={t('sentGame.end.deletion', { when: when(game.deletedAt) })}
        onHome={home}
        onShareLink={shareLink}
        onReport={report}
        onLike={(position, liked) => api.likeSentDilemma(sentGameId, position, liked)}
        onSendAnother={() =>
          void navigate(SEND_PATH, {
            state: sendAnotherOf(game, you.nickname, you.avatar),
          })
        }
        onSendDilemma={({ dilemmaId, text }) => {
          const state: SendDilemma = {
            ambience: game.settings.ambience,
            dilemma: { dilemmaId, text, from: 'sent-game' },
          };
          void navigate(SEND_PATH, { state });
        }}
      />
    );
  } else {
    const answered = game.you.dilemmas.flatMap(({ dilemmaId }, position) =>
      game.you.answers.some((answer) => answer.dilemmaId === dilemmaId) ? [position] : [],
    );
    const position = changing ?? game.you.nextPosition;
    if (game.you.sittingOut) {
      content = (
        <SittingOutScreen
          header={statusHeader}
          game={game}
          text={t(game.you.takenOut ? 'sentGame.takenOut.text' : 'sentGame.sittingOut.text', {
            when: when(game.deadlineAt),
          })}
          onRemind={invite}
          onPlayAgain={() => void api.playAgain(sentGameId).catch(failing).then(refresh)}
          onHome={home}
        />
      );
    } else if (position === null || position === undefined) {
      content = (
        <FinishedScreen
          header={statusHeader}
          game={game}
          text={t('sentGame.sent.text', { when: when(game.deadlineAt) })}
          onRemind={invite}
          onChange={answered.length > 0 ? () => setChanging(answered[0]) : undefined}
        />
      );
    } else {
      const answer = async (draft: AnswerDraft) => {
        const { dilemmaId, vote, votePredictions, distributionPrediction, ready } = draft;
        try {
          await api.answerSentDilemma(sentGameId, dilemmaId, {
            vote,
            language,
            ...(votePredictions && { votePredictions }),
            ...(distributionPrediction && { distributionPrediction }),
            ...(ready !== undefined && { ready }),
          });
        } catch {
          // Shown again from what the game has: the member answers it once more, on the same
          // dilemma also while changing the answers.
          setFailedAnswer((count) => count + 1);
          setFailed('answer');
          await refresh();
          return;
        }
        if (changing !== undefined) {
          const next = answered.find((candidate) => candidate > changing);
          setChanging(next);
        }
        const after = await refresh();
        if (after?.closed) setClosedIt(true);
      };
      content = (
        <SentPlayScreen
          key={`${position}:${failedAnswer}`}
          game={game}
          position={position}
          onAnswer={(draft) => void answer(draft)}
          onReport={report}
          onSkip={(dilemmaId) =>
            void api.skipSentDilemma(sentGameId, dilemmaId).catch(failing).then(refresh)
          }
          onShareLink={shareLink}
          onLetGoOfNickname={() =>
            void api.letGoOfNickname(sentGameId).catch(failing).then(refresh)
          }
          onSitOut={
            changing === undefined
              ? () => void api.sitOut(sentGameId).catch(failing).then(refresh).then(afterClosing)
              : undefined
          }
          onStopChanging={changing === undefined ? undefined : () => setChanging(undefined)}
          onManage={manage}
          onHome={home}
        />
      );
    }
  }
  return (
    <SelfPlayerIdProvider playerId={game.you.memberId}>
      {content}
      {failed === 'answer' && <AnswerNotSaved onDismiss={() => setFailed(undefined)} />}
      {failed === 'action' && <FailedNotice onDismiss={() => setFailed(undefined)} />}
      {managing && (
        <ManageSheet
          game={game}
          onTakeOut={(member) => {
            setManaging(false);
            setConfirming({ kind: 'take-out', member });
          }}
          onCloseNow={() => {
            setManaging(false);
            setConfirming({ kind: 'close-now' });
          }}
          onClose={() => setManaging(false)}
        />
      )}
      {confirming?.kind === 'take-out' && (
        <TakeOutDialog
          member={confirming.member}
          onConfirm={() => confirm(confirming)}
          onClose={() => setConfirming(undefined)}
        />
      )}
      {confirming?.kind === 'close-now' && (
        <CloseNowDialog
          game={game}
          onConfirm={() => confirm(confirming)}
          onClose={() => setConfirming(undefined)}
        />
      )}
    </SelfPlayerIdProvider>
  );
}

/** «Enviar otra al grupo»: the same group, whoever presses it as the sender of the next one. */
export function sendAnotherOf(
  game: ClaimedSentGame,
  nickname: string,
  avatar: AvatarDto,
): SendAnother {
  return {
    nickname,
    avatar,
    members: game.members
      .filter(({ memberId }) => memberId !== game.you.memberId)
      .map((member) => member.nickname),
  };
}
