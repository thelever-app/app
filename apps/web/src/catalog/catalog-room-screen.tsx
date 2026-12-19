import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { ScreenHeader } from '../components/screen-header.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import { myDilemmaPath } from '../my-dilemmas/my-dilemmas.ts';
import { useGoBack } from '../navigation/app-history.ts';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { CreateRoomForm, type FirstDilemma } from '../screens/create-room-form.tsx';
import { JoinRefusal } from '../screens/join-refusal.tsx';
import { RoomFormLoading } from '../screens/room-form-loading.tsx';
import screen from '../screens/screen.module.css';
import styles from '../screens/play-dilemma-screen.module.css';
import { catalogDilemmaPath } from './catalog-paths.ts';

type Load =
  | { readonly status: 'found'; readonly dilemma: FirstDilemma }
  | { readonly status: 'not-found' | 'only-for-adults' | 'failed' };

/**
 * /catalog/:publicId/new, where «Jugar en vivo» of the detail of a dilemma leads: the form to
 * create the room, which starts with that dilemma and takes its language for the dilemmas.
 */
export function CatalogRoomScreen() {
  const api = useRoomApi();
  const { publicId = '' } = useParams();
  const find = useCallback(
    () =>
      api
        .catalogDilemma(publicId)
        .then(({ dilemmaId, name, text, category, minimumAge, language, compromising }) => ({
          dilemmaId,
          ...(name !== undefined && { name }),
          text,
          category,
          minimumAge,
          language,
          compromising,
        })),
    [api, publicId],
  );
  return <RoomWithFirstDilemma find={find} back={catalogDilemmaPath(publicId)} />;
}

/**
 * /my-dilemmas/:dilemmaId/new, where «Jugar en vivo» of the page of a dilemma of the player leads:
 * the same form, with that dilemma in the language of the device.
 */
export function MyDilemmaRoomScreen() {
  const { i18n } = useTranslation();
  const api = useRoomApi();
  const { dilemmaId = '' } = useParams();
  const language = deviceLanguage(i18n);
  const find = useCallback(
    () =>
      api.myDilemma(dilemmaId, language).then((dilemma) => ({
        dilemmaId: dilemma.dilemmaId,
        text: dilemma.text,
        category: dilemma.category,
        minimumAge: dilemma.minimumAge,
        language: dilemma.language,
        compromising: dilemma.compromising,
      })),
    [api, dilemmaId, language],
  );
  return <RoomWithFirstDilemma find={find} back={myDilemmaPath(dilemmaId)} />;
}

interface RoomWithFirstDilemmaProps {
  /** The dilemma the room starts with; a new function asks again. */
  readonly find: () => Promise<FirstDilemma>;
  /** Where going back leads when the app opened here. */
  readonly back: string;
}

/** The form to create a room that starts with a dilemma, once found. */
function RoomWithFirstDilemma({ find, back }: RoomWithFirstDilemmaProps) {
  const { t } = useTranslation();
  const goBack = useGoBack(back);
  const [load, setLoad] = useState<{
    readonly find: () => Promise<FirstDilemma>;
    readonly load: Load;
  }>();

  useEffect(() => {
    let current = true;
    find().then(
      (dilemma) => current && setLoad({ find, load: { status: 'found', dilemma } }),
      (error: unknown) => {
        if (!current) return;
        const code = error instanceof RoomApiError ? error.code : undefined;
        const status =
          code === 'dilemma-not-found'
            ? 'not-found'
            : code === 'dilemma-only-for-adults'
              ? 'only-for-adults'
              : 'failed';
        setLoad({ find, load: { status } });
      },
    );
    return () => {
      current = false;
    };
  }, [find]);
  const shown = load?.find === find ? load.load : undefined;

  if (shown?.status === 'only-for-adults') {
    return <JoinRefusal code="dilemma-only-for-adults" onAction={goBack} />;
  }

  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <ScreenHeader
        back={goBack}
        backLabel={t('home.back')}
        title={t('playDilemma.title')}
        titleBelow
      />
      <main className={styles.body}>
        {shown === undefined && <RoomFormLoading label={t('playDilemma.loading')} />}
        {shown?.status === 'not-found' && <p role="alert">{t('playDilemma.notFound')}</p>}
        {shown?.status === 'failed' && <p role="alert">{t('roomErrors.unknown')}</p>}
        {shown?.status === 'found' && <CreateRoomForm firstDilemma={shown.dilemma} />}
      </main>
    </div>
  );
}
