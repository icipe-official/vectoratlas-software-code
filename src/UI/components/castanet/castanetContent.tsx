import { ReactNode, useEffect, useRef, useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { useLocale, useTranslations } from 'next-intl';
import SectionPanel from '../layout/sectionPanel';

/* ---------- Content (text comes from the CastanetPage messages) ---------- */

const DATASET_URL = '/castanet/CASTANet-validated-data.csv';

const PARTNERS = [
  {
    name: 'Vector Atlas',
    roleKey: 'platform',
    href: 'https://vectoratlas.icipe.org',
    logo: '/vector-atlas-logo.png',
  },
  {
    name: 'Gates Foundation',
    roleKey: 'funder',
    href: 'https://www.gatesfoundation.org',
    logo: '/partners/gates%20foundation.png',
  },
] as const;

const RECORD_KEYS = [
  'observation',
  'itnCondition',
  'entomological',
  'clinical',
] as const;

const BY_COUNTRY = [
  ['tanzania', 1006],
  ['benin', 491],
  ['kenya', 123],
  ['cotedivoire', 112],
  ['gambia', 79],
  ['burkinafaso', 77],
  ['cameroon', 56],
  ['ethiopia', 5],
] as const;

const BY_NET_CLASS = [
  ['pyrethroidOnly', 906],
  ['chlorfenapyr', 273],
  ['pyriproxyfen', 247],
  ['pbo', 198],
  ['untreated', 163],
  ['unknown', 162],
] as const;

/* ---------- Styling ---------- */

const GREEN = '#0b7a3e';
const GREEN_DARK = '#07582c';
const YELLOW = '#e9b93f';
const BORDER = '#dbe3de';

const reduceMotion = '@media (prefers-reduced-motion: reduce)';

const cardSx = {
  border: `1px solid ${BORDER}`,
  borderRadius: 2,
  backgroundColor: '#fff',
  padding: 2.5,
  transition:
    'transform .25s ease, box-shadow .25s ease, border-color .25s ease',
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: '0 10px 28px rgba(11, 122, 62, 0.14)',
    borderColor: GREEN,
  },
  [reduceMotion]: {
    transition: 'none',
    '&:hover': { transform: 'none' },
  },
};

const bodySx = {
  fontSize: '1.15rem',
  lineHeight: 2,
  textAlign: 'justify' as const,
  marginBottom: 2,
};

const buttonSx = {
  textTransform: 'none' as const,
  fontWeight: 600,
  fontSize: '1rem',
  borderRadius: 2,
  px: 3,
  py: 1.2,
  bgcolor: GREEN,
  transition: 'transform .2s ease, box-shadow .2s ease, background-color .2s',
  '&:hover': {
    bgcolor: GREEN_DARK,
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 20px rgba(11, 122, 62, 0.25)',
  },
  [reduceMotion]: {
    transition: 'none',
    '&:hover': { transform: 'none' },
  },
};

/* ---------- Scroll animation helpers ---------- */

function useInView<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, inView] as const;
}

function Reveal({ children }: { children: ReactNode }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <Box
      ref={ref}
      sx={{
        opacity: inView ? 1 : 0,
        transform: inView ? 'none' : 'translateY(18px)',
        transition: 'opacity .6s ease, transform .6s ease',
        [reduceMotion]: { opacity: 1, transform: 'none', transition: 'none' },
      }}
    >
      {children}
    </Box>
  );
}

function BarList({
  rows,
  color,
  label,
}: {
  rows: readonly (readonly [string, number])[];
  color: string;
  label: string;
}) {
  const locale = useLocale();
  const [ref, inView] = useInView<HTMLUListElement>(0.25);
  const max = Math.max(...rows.map(([, n]) => n));

  return (
    <Box
      component="ul"
      ref={ref}
      aria-label={label}
      sx={{ listStyle: 'none', p: 0, m: 0 }}
    >
      {rows.map(([name, n], i) => (
        <Box
          component="li"
          key={name}
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '7.5rem 1fr 3.2rem',
              sm: '9rem 1fr 3.5rem',
            },
            alignItems: 'center',
            gap: 1.5,
            py: 0.7,
            fontSize: '1rem',
            borderRadius: 1,
            transition: 'background-color .2s ease',
            '&:hover': { backgroundColor: '#f4f8f5' },
          }}
        >
          <span>{name}</span>
          <Box sx={{ bgcolor: '#eef2ef', borderRadius: '4px', height: 14 }}>
            <Box
              sx={{
                width: inView ? `${Math.max((n / max) * 100, 1.5)}%` : '0%',
                height: '100%',
                bgcolor: color,
                borderRadius: '4px',
                transition: `width .9s cubic-bezier(.22,.61,.36,1) ${i * 70}ms`,
                [reduceMotion]: { transition: 'none' },
              }}
            />
          </Box>
          <Box
            component="span"
            sx={{ textAlign: 'right', color: 'text.secondary' }}
          >
            {n.toLocaleString(locale)}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/* ---------- Sections ---------- */

function CastanetContent(): JSX.Element {
  const t = useTranslations('CastanetPage');
  const locale = useLocale();
  const fmt = (n: number) => n.toLocaleString(locale);

  const figures = [
    { value: fmt(1949), label: t('statistics.figures.rows') },
    { value: fmt(31), label: t('statistics.figures.studies') },
    { value: fmt(8), label: t('statistics.figures.countries') },
    { value: '1996–2023', label: t('statistics.figures.period') },
  ];

  const records = RECORD_KEYS.map((k) => ({
    key: k,
    title: t(`records.${k}.title`),
    text: t(`records.${k}.text`),
  }));

  const countryRows = BY_COUNTRY.map(
    ([k, n]) => [t(`countries.${k}`), n] as const
  );
  const netClassRows = BY_NET_CLASS.map(
    ([k, n]) => [t(`netClasses.${k}`), n] as const
  );

  return (
    <>
      {/* 1. Overview */}
      <Reveal>
        <SectionPanel title={t('overview.title')}>
          <div id="castanet-overview">
            <Typography sx={bodySx}>{t('overview.intro1')}</Typography>
            <Typography sx={bodySx}>{t('overview.intro2')}</Typography>

            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 600, color: GREEN_DARK, mt: 3, mb: 1.5 }}
            >
              {t('overview.recordsHeading')}
            </Typography>
            <Typography sx={bodySx}>{t('overview.recordsIntro')}</Typography>
            <Box
              component="ul"
              sx={{
                listStyle: 'none',
                p: 0,
                m: 0,
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 2,
              }}
            >
              {records.map((r) => (
                <Box
                  component="li"
                  key={r.key}
                  sx={{ ...cardSx, borderLeft: `4px solid ${GREEN}` }}
                >
                  <Typography
                    variant="subtitle1"
                    sx={{ fontWeight: 600, color: GREEN_DARK }}
                  >
                    {r.title}
                  </Typography>
                  <Typography color="text.secondary" sx={{ lineHeight: 1.7 }}>
                    {r.text}
                  </Typography>
                </Box>
              ))}
            </Box>
            <Typography
              color="text.secondary"
              sx={{ mt: 2.5, lineHeight: 1.8, textAlign: 'justify' }}
            >
              {t('overview.recordsNote', {
                clinical: fmt(1003),
                entomological: fmt(867),
                durability: fmt(79),
              })}
            </Typography>
          </div>
        </SectionPanel>
      </Reveal>

      {/* 2. Download */}
      <Reveal>
        <SectionPanel title={t('download.title')}>
          <div id="castanet-download">
            <Typography sx={bodySx}>{t('download.intro')}</Typography>
            <Box
              sx={{
                ...cardSx,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 2,
                backgroundColor: '#f6f9f7',
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 600, color: GREEN_DARK }}
              >
                {t('download.cardTitle')}
              </Typography>
              <Button
                variant="contained"
                href={DATASET_URL}
                download
                sx={buttonSx}
              >
                {t('download.button')}
              </Button>
            </Box>
          </div>
        </SectionPanel>
      </Reveal>

      {/* 3. Statistics */}
      <Reveal>
        <SectionPanel title={t('statistics.title')}>
          <div id="castanet-statistics">
            <Box
              component="dl"
              aria-label={t('statistics.glance')}
              sx={{
                m: 0,
                mb: 4,
                px: 3,
                py: 4,
                display: 'grid',
                gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
                rowGap: 3,
                columnGap: 2,
                textAlign: 'center',
                backgroundColor: '#fff',
                borderRadius: 2,
                boxShadow: '0 2px 12px rgba(0, 0, 0, 0.14)',
                transition: 'box-shadow .25s ease',
                '&:hover': { boxShadow: '0 6px 22px rgba(11, 122, 62, 0.18)' },
                [reduceMotion]: { transition: 'none' },
              }}
            >
              {figures.map((f) => (
                <Box key={f.label}>
                  <Typography
                    component="dd"
                    sx={{
                      m: 0,
                      fontSize: { xs: '2rem', md: '2.8rem' },
                      lineHeight: 1.15,
                      color: GREEN,
                    }}
                  >
                    {f.value}
                  </Typography>
                  <Typography
                    component="dt"
                    sx={{ fontSize: '1.1rem', mt: 0.5 }}
                  >
                    {f.label}
                  </Typography>
                </Box>
              ))}
            </Box>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: { xs: 3, md: 6 },
              }}
            >
              <Box>
                <Typography
                  variant="subtitle1"
                  sx={{ fontWeight: 600, color: GREEN_DARK, mb: 1 }}
                >
                  {t('statistics.byCountry')}
                </Typography>
                <BarList
                  rows={countryRows}
                  color={GREEN}
                  label={t('statistics.byCountry')}
                />
              </Box>
              <Box>
                <Typography
                  variant="subtitle1"
                  sx={{ fontWeight: 600, color: GREEN_DARK, mb: 1 }}
                >
                  {t('statistics.byNetClass')}
                </Typography>
                <BarList
                  rows={netClassRows}
                  color={YELLOW}
                  label={t('statistics.byNetClass')}
                />
              </Box>
            </Box>
            <Typography
              sx={{
                mt: 3,
                p: 2,
                lineHeight: 1.8,
                textAlign: 'justify',
                bgcolor: '#f6f9f7',
                borderLeft: `4px solid ${YELLOW}`,
                borderRadius: '0 8px 8px 0',
              }}
            >
              <strong>{t('statistics.locationLabel')}</strong>{' '}
              {t('statistics.locationText')}
            </Typography>
          </div>
        </SectionPanel>
      </Reveal>

      {/* 4. Partners */}
      <Reveal>
        <SectionPanel title={t('partners.title')}>
          <div id="castanet-partners">
            <Typography sx={bodySx}>{t('partners.intro')}</Typography>
            <Box
              component="ul"
              sx={{
                listStyle: 'none',
                p: 0,
                m: 0,
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 2,
              }}
            >
              {PARTNERS.map((p) => (
                <li key={p.name}>
                  <Box
                    component="a"
                    href={p.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{
                      ...cardSx,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 1.5,
                      minHeight: 150,
                      textDecoration: 'none',
                      color: 'inherit',
                      '& img': { transition: 'transform .3s ease' },
                      '&:hover': {
                        ...cardSx['&:hover'],
                        '& img': { transform: 'scale(1.05)' },
                      },
                      '&:focus-visible': {
                        outline: `3px solid ${YELLOW}`,
                        outlineOffset: 2,
                      },
                      [reduceMotion]: {
                        transition: 'none',
                        '&:hover': {
                          transform: 'none',
                          '& img': { transform: 'none' },
                        },
                      },
                    }}
                  >
                    <Box
                      component="img"
                      src={p.logo}
                      alt={p.name}
                      sx={{ maxWidth: 190, maxHeight: 70, height: 'auto' }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {t(`partners.roles.${p.roleKey}`)}
                    </Typography>
                  </Box>
                </li>
              ))}
            </Box>
          </div>
        </SectionPanel>
      </Reveal>
    </>
  );
}

export default CastanetContent;
