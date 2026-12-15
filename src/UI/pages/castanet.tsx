import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Container,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { GetServerSidePropsContext } from 'next';
import SectionPanel from '../components/layout/sectionPanel';
import { getMessages } from '../utils/localization';

/* ---------- Content ---------- */

const DATASET_URL = '/castanet/CASTANet-validated-data.csv';

const PARTNERS = [
  {
    name: 'Vector Atlas',
    role: 'Platform',
    href: 'https://vectoratlas.icipe.org',
    logo: '/vector-atlas-logo.png',
  },
  {
    name: 'Gates Foundation',
    role: 'Funder',
    href: 'https://www.gatesfoundation.org',
    logo: '/partners/gates%20foundation.png',
  },
];

const FIGURES = [
  { value: '1,949', label: 'rows of data' },
  { value: '31', label: 'studies' },
  { value: '8', label: 'African countries' },
  { value: '1996–2023', label: 'study period' },
];

const RECORDS = [
  {
    title: 'Observation',
    text: 'Place, time, study design and background malaria context.',
  },
  {
    title: 'ITN condition',
    text: 'Net brand, material, insecticides, washes, age, holes, physical integrity and measured insecticide concentration.',
  },
  {
    title: 'Entomological outcome',
    text: 'Mosquito mortality, catches per night, entomological inoculation rate, sporozoite rate and allele frequencies.',
  },
  {
    title: 'Clinical outcome',
    text: 'Parasite rates, clinical malaria incidence, anaemia and net use.',
  },
];

const BY_COUNTRY = [
  ['Tanzania', 1006],
  ['Benin', 491],
  ['Kenya', 123],
  ["Côte d'Ivoire", 112],
  ['The Gambia', 79],
  ['Burkina Faso', 77],
  ['Cameroon', 56],
  ['Ethiopia', 5],
] as const;

const BY_NET_CLASS = [
  ['Pyrethroid-only', 906],
  ['Chlorfenapyr', 273],
  ['Pyriproxyfen', 247],
  ['PBO', 198],
  ['Untreated', 163],
  ['Unknown', 162],
] as const;

const QUESTIONS = [
  {
    title: 'How fast do nets decay?',
    text: 'Compare mortality, insecticide content and physical condition as nets age.',
  },
  {
    title: 'Which net class works best?',
    text: 'Compare net classes by age, study type and setting.',
  },
  {
    title: 'Does resistance weaken nets?',
    text: 'Pair net results with Vector Atlas insecticide resistance records.',
  },
  {
    title: 'Do nets reduce malaria?',
    text: 'Follow net use, mosquito outcomes and parasite rates at one site over time.',
  },
];

/* ---------- Styling ---------- */

const GREEN = '#0b7a3e';
const GREEN_DARK = '#07582c';
const YELLOW = '#e9b93f';
const BORDER = '#dbe3de';

const reduceMotion = '@media (prefers-reduced-motion: reduce)';

// Shared card look with a gentle lift on hover.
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
  maxWidth: '60rem',
  fontSize: '1.05rem',
  lineHeight: 1.85,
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
  transition: 'transform .2s ease, box-shadow .2s ease, background-color .2s',
  '&:hover': {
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

// Fades and slides content up once, the first time it scrolls into view.
function Reveal({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <Box
      ref={ref}
      sx={{
        opacity: inView ? 1 : 0,
        transform: inView ? 'none' : 'translateY(18px)',
        transition: `opacity .6s ease ${delay}ms, transform .6s ease ${delay}ms`,
        [reduceMotion]: { opacity: 1, transform: 'none', transition: 'none' },
      }}
    >
      {children}
    </Box>
  );
}

/* ---------- Components ---------- */

function BarList({
  rows,
  color,
  label,
}: {
  rows: readonly (readonly [string, number])[];
  color: string;
  label: string;
}) {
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
            fontSize: '0.98rem',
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
            {n.toLocaleString('en-US')}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

/* ---------- Page ---------- */

function Castanet(): JSX.Element {
  const theme = useTheme();
  const isMatch = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <div>
      <main>
        <Container sx={{ padding: '10px', maxWidth: isMatch ? null : '75%' }}>
          {/* Hero */}
          <Reveal>
            <SectionPanel title="CASTANet">
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '3fr 2fr' },
                  gap: { xs: 3, md: 5 },
                  alignItems: 'center',
                }}
              >
                <Box>
                  <Typography sx={{ ...bodySx, fontSize: '1.2rem' }}>
                    A collection of studies on insecticide-treated nets (ITNs)
                    in Africa. It records how each net was made and kept, what
                    happened to mosquitoes around it, and what happened to the
                    people who slept under it.
                  </Typography>
                  <Box
                    sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 3 }}
                  >
                    <Button
                      variant="contained"
                      href={DATASET_URL}
                      download
                      sx={{
                        ...buttonSx,
                        bgcolor: GREEN,
                        '&:hover': {
                          ...buttonSx['&:hover'],
                          bgcolor: GREEN_DARK,
                        },
                      }}
                    >
                      Download the dataset
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => scrollToId('castanet-contents')}
                      sx={{
                        ...buttonSx,
                        color: GREEN,
                        borderColor: GREEN,
                        '&:hover': {
                          ...buttonSx['&:hover'],
                          borderColor: GREEN_DARK,
                          bgcolor: '#f1f8f3',
                        },
                      }}
                    >
                      See what is inside
                    </Button>
                  </Box>
                </Box>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 1.5,
                  }}
                >
                  {FIGURES.map((f) => (
                    <Box
                      key={f.label}
                      sx={{
                        ...cardSx,
                        padding: 2,
                        borderTop: `4px solid ${YELLOW}`,
                      }}
                    >
                      <Typography
                        component="p"
                        sx={{
                          fontSize: { xs: '1.5rem', md: '1.7rem' },
                          fontWeight: 700,
                          color: GREEN,
                          lineHeight: 1.15,
                        }}
                      >
                        {f.value}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {f.label}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            </SectionPanel>
          </Reveal>

          {/* What it is */}
          <Reveal>
            <SectionPanel title="What CASTANet is">
              <Typography sx={bodySx}>
                CASTANet gathers results from published studies that tested ITNs
                in the field and in the lab. Each row ties together a study site
                and time, the net that was used, and one measured outcome.
              </Typography>
              <Typography sx={{ ...bodySx, marginBottom: 0 }}>
                Vector Atlas answers where a vector is, how it behaves and
                whether it resists insecticides. CASTANet adds the next
                question: how well do ITNs work against it?
              </Typography>
            </SectionPanel>
          </Reveal>

          {/* Contents */}
          <Reveal>
            <SectionPanel title="What each record contains">
              <div id="castanet-contents" style={{ scrollMarginTop: 110 }}>
                <Typography sx={bodySx}>
                  The dataset has 388 columns, organised into four linked record
                  types. Rows are connected by an observation reference and an
                  ITN condition reference.
                </Typography>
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
                  {RECORDS.map((r) => (
                    <Box
                      component="li"
                      key={r.title}
                      sx={{ ...cardSx, borderLeft: `4px solid ${GREEN}` }}
                    >
                      <Typography
                        variant="subtitle1"
                        sx={{ fontWeight: 600, color: GREEN_DARK }}
                      >
                        {r.title}
                      </Typography>
                      <Typography
                        color="text.secondary"
                        sx={{ lineHeight: 1.7 }}
                      >
                        {r.text}
                      </Typography>
                    </Box>
                  ))}
                </Box>
                <Typography
                  color="text.secondary"
                  sx={{ mt: 2.5, maxWidth: '60rem', lineHeight: 1.7 }}
                >
                  Each row carries either a clinical (1,003 rows) or an
                  entomological (867 rows) outcome, not both. The remaining 79
                  rows come from durability surveys and describe the net only.
                </Typography>
              </div>
            </SectionPanel>
          </Reveal>

          {/* Coverage */}
          <Reveal>
            <SectionPanel title="Coverage">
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
                    Rows by country
                  </Typography>
                  <BarList
                    rows={BY_COUNTRY}
                    color={GREEN}
                    label="Rows by country"
                  />
                </Box>
                <Box>
                  <Typography
                    variant="subtitle1"
                    sx={{ fontWeight: 600, color: GREEN_DARK, mb: 1 }}
                  >
                    Rows by net class
                  </Typography>
                  <BarList
                    rows={BY_NET_CLASS}
                    color={YELLOW}
                    label="Rows by net class"
                  />
                </Box>
              </Box>
              <Typography
                sx={{
                  mt: 3,
                  p: 2,
                  maxWidth: '60rem',
                  lineHeight: 1.7,
                  bgcolor: '#f6f9f7',
                  borderLeft: `4px solid ${YELLOW}`,
                  borderRadius: '0 8px 8px 0',
                }}
              >
                <strong>Location precision.</strong> Every row has a country and
                93% have a named site. About 18% have exact point coordinates.
                Seventy-seven rows describe only the net and can be located at
                country level only.
              </Typography>
            </SectionPanel>
          </Reveal>

          {/* Questions */}
          <Reveal>
            <SectionPanel title="Questions the data can help answer">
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
                {QUESTIONS.map((q) => (
                  <Box
                    component="li"
                    key={q.title}
                    sx={{ ...cardSx, borderLeft: `4px solid ${YELLOW}` }}
                  >
                    <Typography
                      variant="subtitle1"
                      sx={{ fontWeight: 600, color: GREEN_DARK }}
                    >
                      {q.title}
                    </Typography>
                    <Typography color="text.secondary" sx={{ lineHeight: 1.7 }}>
                      {q.text}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </SectionPanel>
          </Reveal>

          {/* Download */}
          <Reveal>
            <SectionPanel title="Download the data">
              <div id="castanet-download" style={{ scrollMarginTop: 110 }}>
                <Typography sx={bodySx}>
                  The validated dataset is a single CSV file. Each row is one
                  observation, net and outcome. Filter by <em>type</em> to
                  separate clinical from entomological rows.
                </Typography>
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
                  <Box>
                    <Typography
                      variant="subtitle1"
                      sx={{ fontWeight: 600, color: GREEN_DARK }}
                    >
                      CASTANet validated data
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      CSV · 3.5 MB · 1,949 rows × 388 columns
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    href={DATASET_URL}
                    download
                    sx={{
                      ...buttonSx,
                      bgcolor: GREEN,
                      '&:hover': {
                        ...buttonSx['&:hover'],
                        bgcolor: GREEN_DARK,
                      },
                    }}
                  >
                    Download CSV
                  </Button>
                </Box>
              </div>
            </SectionPanel>
          </Reveal>

          {/* Partners */}
          <Reveal>
            <SectionPanel title="Partners">
              <Typography sx={bodySx}>
                CASTANet is part of the Vector Atlas platform and is supported
                by the following organisations.
              </Typography>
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
                        '& img': {
                          transition: 'transform .3s ease',
                        },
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
                        {p.role}
                      </Typography>
                    </Box>
                  </li>
                ))}
              </Box>
            </SectionPanel>
          </Reveal>
        </Container>
      </main>
    </div>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return await getMessages(context);
}

export default Castanet;
