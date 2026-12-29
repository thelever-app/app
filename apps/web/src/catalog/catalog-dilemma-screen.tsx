import type { CatalogDilemmaResponseDto, ReportReasonDto } from '@thelever-app/protocol';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { FailedNotice } from '../components/failed-notice.tsx';
import { Icon } from '../components/icon.tsx';
import { RefusalScreen } from '../components/refusal-screen.tsx';
import { MomentToast } from '../game/report-thanks.tsx';
import { ReportSheet } from '../game/report-sheet.tsx';
import { DilemmaText } from '../game/dilemma-text.tsx';
import { optionColor } from '../my-dilemmas/dilemma-editor.tsx';
import { useGoBack, useGoBackTo } from '../navigation/app-history.ts';
import { RoomApiError } from '../room/room-api.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { JoinRefusal } from '../screens/join-refusal.tsx';
import screen from '../screens/screen.module.css';
import type { SendDilemma } from '../sent-game/send-screen.tsx';
import { ShareDilemma } from '../share-dilemma/share-dilemma.tsx';
import { SEND_PATH } from '../sent-game/sent-game-paths.ts';
import { ILLEGAL_CONTENT_PATH } from '../settings/settings-paths.ts';
import { CATALOG_PATH, catalogRoomPath, catalogVotePath } from './catalog-paths.ts';
import { ambienceToSend } from './ambience-to-send.ts';
import { CatalogDilemmaLoading } from './catalog-loading.tsx';
import { DilemmaMarks } from './dilemma-marks.tsx';
import { HowItIsDoing } from './how-it-is-doing.tsx';
import styles from './catalog.module.css';

type Load =
  | { readonly status: 'loaded'; readonly dilemma: CatalogDilemmaResponseDto }
  | { readonly status: 'not-found' | 'only-for-adults' | 'failed' };

/**
 * /catalog/:publicId: a dilemma of the catalog with its options, tags and how it is doing, but
 * never how people voted it. The player likes it, reports it, or plays it: live, sent to the group
 * or alone, but one with the gap «alguien del grupo», which needs a group. And shares it with its
 * link.
 */
export function CatalogDilemmaScreen() {
  const { t } = useTranslation();
  const api = useRoomApi();
  const navigate = useNavigate();
  const goBack = useGoBack(CATALOG_PATH);
  // Who came by the link of a dilemma has the home, not the catalog, before this screen.
  const goToCatalog = useGoBackTo(CATALOG_PATH);
  const { publicId = '' } = useParams();
  const [load, setLoad] = useState<{ readonly publicId: string; readonly load: Load }>();
  // What the player did here, over what the detail said.
  const [liked, setLiked] = useState<boolean>();
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const [failed, setFailed] = useState(false);
  const forgetReported = useCallback(() => setReported(false), []);

  useEffect(() => {
    let current = true;
    api.catalogDilemma(publicId).then(
      (dilemma) => current && setLoad({ publicId, load: { status: 'loaded', dilemma } }),
      (error: unknown) => {
        if (!current) return;
        const code = error instanceof RoomApiError ? error.code : undefined;
        const status =
          code === 'dilemma-not-found'
            ? 'not-found'
            : code === 'dilemma-only-for-adults'
              ? 'only-for-adults'
              : 'failed';
        setLoad({ publicId, load: { status } });
      },
    );
    return () => {
      current = false;
    };
  }, [api, publicId]);
  const shown = load?.publicId === publicId ? load.load : undefined;

  if (shown?.status === 'only-for-adults') {
    return <JoinRefusal code="dilemma-only-for-adults" onAction={goBack} />;
  }
  if (shown?.status === 'not-found') {
    return (
      <RefusalScreen
        onBack={goBack}
        backLabel={t('home.back')}
        title={t('catalog.notFound.title')}
        text={t('catalog.notFound.text')}
        action={{ label: t('catalog.notFound.action'), onClick: goToCatalog }}
      />
    );
  }
  const dilemma = shown?.status === 'loaded' ? shown.dilemma : undefined;
  const likedNow = liked ?? dilemma?.liked != null;

  const like = () => {
    if (!dilemma) return;
    const next = !likedNow;
    setLiked(next);
    api.likeFromCatalog(dilemma.dilemmaId, next).catch(() => {
      setLiked(!next);
      setFailed(true);
    });
  };

  const report = (reason: ReportReasonDto, comment: string) => {
    if (!dilemma) return;
    setReporting(false);
    api
      .reportFromCatalog(dilemma.dilemmaId, {
        reason,
        ...(comment.trim() && { comment: comment.trim() }),
        language: dilemma.language,
      })
      .then(
        () => setReported(true),
        () => setFailed(true),
      );
  };

  const send = () => {
    if (!dilemma) return;
    const state: SendDilemma = {
      ambience: ambienceToSend(dilemma),
      dilemma: {
        dilemmaId: dilemma.dilemmaId,
        text: dilemma.text,
        from: 'catalog',
        language: dilemma.language,
      },
    };
    void navigate(SEND_PATH, { state });
  };

  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <header className={styles.detailHeader}>
        <button type="button" className={styles.back} aria-label={t('home.back')} onClick={goBack}>
          <Icon name="arrowBack" />
        </button>
        {dilemma && !dilemma.own && (
          <button
            type="button"
            className={styles.iconButton}
            aria-label={t('catalog.report')}
            onClick={() => setReporting(true)}
          >
            <Icon name="flag" size={22} />
          </button>
        )}
      </header>
      {shown?.status === 'failed' && (
        <main className={styles.detail}>
          <p role="alert" className={styles.caption}>
            {t('roomErrors.unknown')}
          </p>
        </main>
      )}
      {shown === undefined && (
        <main className={styles.detail} aria-busy="true">
          <CatalogDilemmaLoading />
        </main>
      )}
      {dilemma && (
        <>
          <main className={styles.detail} data-testid="catalog-detail">
            <article className={styles.article}>
              <div className={styles.meta}>
                <span className={styles.caption}>
                  {[
                    t(`categories.${dilemma.category}`),
                    t('pickDilemmas.options', { count: dilemma.options.length }),
                    dilemma.byTheCurationTeam
                      ? t('catalog.byTheTeam')
                      : t('catalog.byTheCommunity'),
                  ].join(' · ')}
                </span>
                <DilemmaMarks
                  forAdults={dilemma.minimumAge === 18}
                  compromising={dilemma.compromising}
                  own={dilemma.own}
                />
              </div>
              <h1 className={styles.dilemma}>
                <DilemmaText text={dilemma.text} personInTheGap={t('pickDilemmas.someone')} />
              </h1>
              <ol className={styles.options} aria-label={t('myDilemmas.manage.options')}>
                {dilemma.options.map((option, index) => (
                  <li
                    key={option.optionId}
                    className={styles.option}
                    style={{ '--swatch': optionColor(index, dilemma.options.length) } as object}
                  >
                    <DilemmaText text={option.text} personInTheGap={t('pickDilemmas.someone')} />
                  </li>
                ))}
              </ol>
            </article>
            <div className={styles.tagsRow}>
              <div className={styles.tags}>
                {dilemma.tags.map((tag) => (
                  <span key={tag} className={styles.tag}>
                    #{tag}
                  </span>
                ))}
              </div>
              {!dilemma.own && (
                <button
                  type="button"
                  className={styles.goodDilemma}
                  aria-pressed={likedNow}
                  disabled={dilemma.liked === 'game'}
                  onClick={like}
                >
                  <Icon name={likedNow ? 'thumbUpFilled' : 'thumbUp'} size={20} />
                  {t('catalog.like')}
                </button>
              )}
            </div>
            <HowItIsDoing
              games={dilemma.statistics.games}
              answers={dilemma.statistics.answers}
              likes={
                dilemma.statistics.likes +
                (liked === undefined ? 0 : Number(liked) - Number(dilemma.liked != null))
              }
              topReactions={dilemma.statistics.topReactions}
              note={t('catalog.allLanguages')}
            />
            <p className={styles.caption}>
              {dilemma.hasGap ? t('catalog.noSplitGap') : t('catalog.noSplit')}
            </p>
            <Link className={styles.link} to={ILLEGAL_CONTENT_PATH}>
              {t('catalog.illegalContent')}
            </Link>
          </main>
          <footer className={styles.footer}>
            <Link className={styles.primary} to={catalogRoomPath(dilemma.publicId)}>
              <Icon name="playArrow" size={22} />
              {t('catalog.playLive')}
            </Link>
            <div className={styles.footerRow}>
              <button type="button" className={styles.secondary} onClick={send}>
                <Icon name="send" size={20} />
                {t('catalog.send')}
              </button>
              {!dilemma.hasGap && (
                <Link className={styles.secondary} to={catalogVotePath(dilemma.publicId)}>
                  <Icon name="howToVote" size={20} />
                  {t('catalog.voteAlone')}
                </Link>
              )}
            </div>
            <ShareDilemma dilemma={dilemma} someone={t('voteAlone.someoneInYourGroup')} />
          </footer>
        </>
      )}
      <ReportSheet
        target={{ kind: 'dilemma' }}
        open={reporting}
        onOpenChange={setReporting}
        onSend={report}
        note={t('catalog.reportNote')}
      />
      {reported && <MomentToast text={t('reportSent.thanks')} onDone={forgetReported} />}
      {failed && <FailedNotice onDismiss={() => setFailed(false)} />}
    </div>
  );
}
