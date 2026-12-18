import { Box, Button, Typography } from '@mui/material';
import { useTranslations } from 'next-intl';
import { SIDEBAR_WIDTH } from './aboutSidebar';

export type AboutView = 'vector-atlas' | 'castanet';

const reduceMotion = '@media (prefers-reduced-motion: reduce)';

// Project names are proper names, so they are not translated
const OPTIONS: { view: AboutView; label: string }[] = [
  { view: 'vector-atlas', label: 'Vector Atlas' },
  { view: 'castanet', label: 'CASTANet' },
];

function AboutSwitcher({
  view,
  onChange,
}: {
  view: AboutView;
  onChange: (view: AboutView) => void;
}) {
  const t = useTranslations('AboutSwitcher');

  return (
    <Box
      component="section"
      aria-label={t('sectionLabel')}
      sx={{
        // Spans the whole window and runs behind the sidebar
        width: '100%',
        // Pull the banner up under the navbar
        mt: { xs: 0, sm: '-64px' },
        // Left padding keeps the content centred in the space beside the sidebar
        pl: {
          xs: 3,
          sm: `${SIDEBAR_WIDTH + 24}px`,
          md: `${SIDEBAR_WIDTH + 48}px`,
        },
        pr: { xs: 3, md: 6 },
        py: { xs: 4, md: 5 },
        color: '#fff',
        textAlign: 'center',
        background:
          'linear-gradient(135deg, #07582c 0%, #0b7a3e 55%, #2e9e5b 100%)',
        boxShadow: '0 6px 20px rgba(7, 88, 44, 0.25)',
      }}
    >
      <Typography
        variant="h4"
        component="h1"
        sx={{
          fontWeight: 600,
          mb: 3,
          fontSize: { xs: '1.6rem', md: '2.2rem' },
        }}
      >
        {t('heading')}
      </Typography>

      <Box
        role="group"
        aria-label={t('groupLabel')}
        sx={{
          display: 'flex',
          justifyContent: 'center',
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        {OPTIONS.map((o) => {
          const active = view === o.view;
          return (
            <Button
              key={o.view}
              onClick={() => onChange(o.view)}
              aria-pressed={active}
              disableElevation
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '1.05rem',
                minWidth: 170,
                px: 4,
                py: 1.4,
                borderRadius: 50,
                border: '2px solid #fff',
                color: active ? '#07582c' : '#fff',
                bgcolor: active ? '#fff' : 'transparent',
                transition:
                  'transform .2s ease, background-color .2s ease, box-shadow .2s ease, color .2s ease',
                '&:hover': {
                  bgcolor: active ? '#fff' : 'rgba(255, 255, 255, 0.18)',
                  transform: 'translateY(-3px)',
                  boxShadow: '0 8px 18px rgba(0, 0, 0, 0.25)',
                },
                '&:focus-visible': {
                  outline: '3px solid #fff',
                  outlineOffset: 3,
                },
                [reduceMotion]: {
                  transition: 'none',
                  '&:hover': { transform: 'none' },
                },
              }}
            >
              {o.label}
            </Button>
          );
        })}
      </Box>
    </Box>
  );
}

export default AboutSwitcher;
