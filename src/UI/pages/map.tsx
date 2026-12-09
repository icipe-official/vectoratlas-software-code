import { useAppSelector } from '../state/hooks';
// import ClientOnly from '../components/shared/clientOnly';
import { is_flag_on } from '../utils/utils';
import MapWrapper from '../components/map/mapView/map-v3';
import { MaintenanceNotice } from '../components/shared/MaintenanceNotice';
import { useRouter } from 'next/router';
import { getMessages } from '../utils/localization';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
// import AuthWrapper from '../components/shared/AuthWrapper';
import { useEffect, useState } from 'react';
function Map(): JSX.Element {
  const feature_flags = useAppSelector((state) => state.config.feature_flags);
  const { query } = useRouter();
  const { doi } = query;
  const doiToPass =
    typeof doi === 'string' ? doi : Array.isArray(doi) ? doi[0] : undefined;
  const t = useTranslations('MapPage');

  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return <div></div>;
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        overflow: 'hidden',
      }}
    >
      {is_flag_on(feature_flags, 'MAP_UPDATE_NOTICE') && (
        <MaintenanceNotice
          title={t('mapUpdateNotice.title')}
          message={t('mapUpdateNotice.message')}
          sx={{ mt: 1, mx: 0, mb: 0, width: '100%', borderRadius: 0 }}
        />
      )}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {is_flag_on(feature_flags, 'MAP') && (
          <MapWrapper {...(doiToPass ? { doiResolverId: doiToPass } : {})} />
        )}
      </div>
    </div>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return await getMessages(context);
}

export default Map;
