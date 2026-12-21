import type { InstallOfferMomentDto } from '@thelever-app/protocol';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useRoomApi } from '../room/room-api-context.tsx';
import { HomeNotice, homeNoticeAction } from '../screens/home-notice.tsx';
import { closeOffer, mayOffer } from './install-offer-state.ts';
import { installPrompt, type InstallPromptEvent } from './install-prompt.ts';

/** Whether the app already runs from the home screen of the device. */
export function isInstalled(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}

/** Safari on iOS makes no offer: it only installs from its Share menu. */
export function isIos(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

/** Whether the offer to install the app shows, with what it offers and how to close it. */
export interface InstallOfferState {
  readonly shown: boolean;
  /** The offer of the browser, where it makes one. */
  readonly offered: InstallPromptEvent | undefined;
  readonly close: () => void;
}

/**
 * Whether the offer to install shows: not once installed, nor where the browser makes no offer but
 * on iOS; once closed, it comes back only after 30 days and a finished game. The home asks it
 * before showing it, since it shows one notice at most.
 */
export function useInstallOffer(): InstallOfferState {
  const offered = useSyncExternalStore(installPrompt.subscribe, installPrompt.current);
  const [closed, setClosed] = useState(() => !mayOffer(Date.now()));
  return {
    shown: !closed && !isInstalled() && (offered !== undefined || isIos()),
    offered,
    close: () => {
      closeOffer(Date.now());
      setClosed(true);
    },
  };
}

/**
 * A discreet offer to install the app on the home screen: with the offer of the browser where it
 * makes one, and with how to do it on iOS. Where a moment is given, the product analytics counts
 * that it showed there and that the player installed it from there.
 */
export function InstallOffer({
  offer,
  moment,
}: {
  readonly offer: InstallOfferState;
  readonly moment?: InstallOfferMomentDto;
}) {
  if (!offer.shown) return null;
  if (moment === undefined) return <InstallNotice offer={offer} />;
  return <CountedInstallOffer offer={offer} moment={moment} />;
}

/** The offer, which the product analytics counts once it shows, and once the player installs. */
function CountedInstallOffer({
  offer,
  moment,
}: {
  readonly offer: InstallOfferState;
  readonly moment: InstallOfferMomentDto;
}) {
  const api = useRoomApi();
  const counted = useRef(false);
  useEffect(() => {
    if (counted.current) return;
    counted.current = true;
    api.installOffered(moment).catch(() => undefined);
  }, [api, moment]);
  return (
    <InstallNotice
      offer={offer}
      onInstalled={() => {
        api.installAccepted(moment).catch(() => undefined);
      }}
    />
  );
}

function InstallNotice({
  offer,
  onInstalled,
}: {
  readonly offer: InstallOfferState;
  readonly onInstalled?: () => void;
}) {
  const { t } = useTranslation();
  const { offered } = offer;
  return (
    <HomeNotice
      label={t('installOffer.title')}
      icon="mobileArrowDown"
      title={t('installOffer.title')}
      text={offered ? t('installOffer.android') : t('installOffer.ios')}
      action={
        offered && (
          <button
            type="button"
            className={homeNoticeAction}
            onClick={() => {
              installPrompt.use();
              void offered.prompt();
              offered.userChoice
                .then(({ outcome }) => {
                  if (outcome === 'accepted') onInstalled?.();
                })
                .catch(() => undefined);
            }}
          >
            {t('installOffer.install')}
          </button>
        )
      }
      closeLabel={t('installOffer.close')}
      onClose={offer.close}
    />
  );
}
