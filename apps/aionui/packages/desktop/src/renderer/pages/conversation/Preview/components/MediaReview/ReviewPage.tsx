import React from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import MediaViewer from './MediaViewer';
import { mediaFromLink } from './mediaLinks';

const ReviewPage: React.FC = () => {
  const { t } = useTranslation();
  const { search } = useLocation();
  const source = mediaFromLink(window.location.origin + '/#/review' + search);
  return (
    <main className='flex flex-col h-full w-full bg-bg-1' style={{ height: '100dvh' }}>
      {source?.fileRef ? (
        <MediaViewer key={search} source={source} standalone />
      ) : (
        <div role='alert' className='m-auto'>
          {t('preview.missingFile.title')}
        </div>
      )}
    </main>
  );
};
export default ReviewPage;
