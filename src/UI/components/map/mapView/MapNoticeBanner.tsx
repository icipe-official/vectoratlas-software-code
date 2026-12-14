import { useState } from 'react';
import { Alert, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useTranslations } from 'next-intl';

/**
 * Compact, floating one-line notice for the map page. It overlays the top of
 * the map (absolute positioning) so it does not push the map down or make the
 * page scroll, and can be dismissed with the close button. Text comes from the
 * `MapPage.mapUpdateNotice.message` translation key.
 */
export const MapNoticeBanner = () => {
  const t = useTranslations('MapPage');
  const [open, setOpen] = useState(true);

  if (!open) return null;

  const message = t('mapUpdateNotice.message');

  return (
    <Alert
      severity="warning"
      icon={false}
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        width: '100%',
        margin: 0,
        zIndex: 1300,
        py: 0.5,
        px: 2,
        borderRadius: 0,
        '& .MuiAlert-message': {
          py: 0.5,
          fontSize: '0.95rem',
        },
      }}
      action={
        <IconButton
          aria-label={t('mapUpdateNotice.close')}
          size="small"
          onClick={() => setOpen(false)}
          sx={{ ml: 1 }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      }
    >
      {message}
    </Alert>
  );
};
