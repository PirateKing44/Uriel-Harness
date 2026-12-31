import { Button, Image, Message, Spin } from '@arco-design/web-react';
import { Copy, Share } from '@icon-park/react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildFileStreamUrl } from '@/renderer/utils/file/fileUrls';
import { openExternalUrl } from '@/renderer/utils/platform';
import { copyText } from '@/renderer/utils/ui/clipboard';
import { registerTabReloader } from '../../context/tabReloaderRegistry';
import { reviewLink, type MediaSource } from './mediaLinks';

export const CopyReviewLink: React.FC<{ link: string }> = ({ link }) => {
  const { t } = useTranslation();
  return (
    <Button
      type='text'
      size='small'
      icon={<Copy />}
      title={t('conversation.pullRequests.copy')}
      onClick={() =>
        void copyText(link).then(
          () => Message.success(t('common.copySuccess')),
          () => Message.error(t('common.copyFailed'))
        )
      }
    >
      {t('conversation.pullRequests.copy')}
    </Button>
  );
};

// The authenticated stream denies framing. Keep that policy intact and only
// embed a typed PDF blob, never an HTML error response or arbitrary file.
const PdfPreview: React.FC<{ src: string; name: string; onError: () => void }> = ({ src, name, onError }) => {
  const [blob, setBlob] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    void fetch(src, { signal: controller.signal, redirect: 'error', referrerPolicy: 'no-referrer' })
      .then(async (response) => {
        if (
          !response.ok ||
          response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/pdf'
        )
          throw new Error();
        const file = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(file);
        setBlob(objectUrl);
      })
      .catch(() => {
        if (!controller.signal.aborted) onError();
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, onError]);
  return blob ? <iframe title={name} src={blob} className='h-full w-full border-0' /> : <Spin />;
};

type Props = { source: MediaSource; tabId?: string; standalone?: boolean };

const MediaViewer: React.FC<Props> = ({ source, tabId, standalone }) => {
  const { t } = useTranslation();
  const { kind, name, fileRef, url } = source;
  const src = fileRef ? buildFileStreamUrl(fileRef) : url;
  const link = fileRef ? reviewLink(fileRef) : url;
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const retry = React.useCallback(() => {
    setFailed(false);
    setLoading(true);
    setAttempt((value) => value + 1);
  }, []);
  const fail = React.useCallback(() => setFailed(true), []);
  useEffect(() => {
    if (!loading || failed || (kind !== 'video' && kind !== 'audio')) return;
    const timeout = window.setTimeout(fail, 30000);
    return () => window.clearTimeout(timeout);
  }, [attempt, fail, failed, kind, loading]);
  useEffect(() => (tabId ? registerTabReloader(tabId, retry) : undefined), [tabId, retry]);
  const player = {
    src,
    controls: true,
    preload: 'metadata',
    'aria-label': name,
    onLoadedMetadata: () => setLoading(false),
    onError: fail,
  } as const;
  return (
    <div className='flex flex-col flex-1 min-h-0 min-w-0 bg-bg-1'>
      {(standalone || url) && (
        <div className='flex items-center gap-6px px-12px py-8px flex-wrap border-b border-b-border-2'>
          <span className='flex-1 truncate text-13px font-medium' title={name}>
            {name}
          </span>
          {link && <CopyReviewLink link={link} />}
          {url && (
            <Button type='text' size='small' icon={<Share />} onClick={() => void openExternalUrl(url)}>
              {t('common.openInSystemBrowser')}
            </Button>
          )}
          {standalone && fileRef && (
            <Button size='small' href={src} anchorProps={{ download: name }}>
              {t('common.download')}
            </Button>
          )}
        </div>
      )}
      <div key={attempt} className='flex-1 relative min-h-0 overflow-hidden flex items-center justify-center bg-fill-1'>
        {!src || failed ? (
          <div role='alert' className='flex flex-col items-center gap-12px p-20px text-t-secondary'>
            <span>{t('conversation.workspace.contextMenu.previewFailed')}</span>
            <Button onClick={retry}>{t('common.retry')}</Button>
          </div>
        ) : (
          <>
            {kind === 'video' && <video {...player} playsInline className='w-full h-full object-contain' />}
            {kind === 'audio' && <audio {...player} className='w-full max-w-560px mx-16px' />}
            {kind === 'image' && (
              <Image
                src={src}
                alt={name}
                onError={fail}
                className='w-full h-full flex items-center justify-center [&_.arco-image-img]:w-full [&_.arco-image-img]:h-full [&_.arco-image-img]:object-contain'
              />
            )}
            {kind === 'pdf' && <PdfPreview src={src} name={name} onError={fail} />}
            {loading && (kind === 'audio' || kind === 'video') && (
              <div className='absolute top-12px pointer-events-none' role='status'>
                <Spin />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
export default MediaViewer;
