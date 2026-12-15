import { Box, Button, Container, Typography } from '@mui/material';
import { useMediaQuery, useTheme } from '@mui/material';
import { GetServerSidePropsContext } from 'next';
import SectionPanel from '../components/layout/sectionPanel';
import { getMessages } from '../utils/localization';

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

const GREEN = '#0b7a3e';
const YELLOW = '#e9b93f';

const FIGURES = [
  { value: '1,949', label: 'rows' },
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

function BarList({
  rows,
  color,
  label,
}: {
  rows: readonly (readonly [string, number])[];
  color: string;
  label: string;
}) {
  const max = Math.max(...rows.map(([, n]) => n));
  return (
    <Box
      component="ul"
      aria-label={label}
      sx={{ listStyle: 'none', p: 0, m: 0 }}
    >
      {rows.map(([name, n]) => (
        <Box
          component="li"
          key={name}
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '7rem 1fr 3rem',
              sm: '8.5rem 1fr 3.5rem',
            },
            alignItems: 'center',
            gap: 1.5,
            py: 0.5,
            fontSize: '0.95rem',
          }}
        >
          <span>{name}</span>
          <Box sx={{ bgcolor: '#f0f2f1', borderRadius: '3px', height: 14 }}>
            <Box
              sx={{
                width: `${Math.max((n / max) * 100, 1)}%`,
                height: '100%',
                bgcolor: color,
                borderRadius: '3px',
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

function Castanet(): JSX.Element {
  const theme = useTheme();
  const isMatch = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <div>
      <main>
        <Container sx={{ padding: '10px', maxWidth: isMatch ? null : '75%' }}>
          <SectionPanel title="CASTANet">
            <Typography
              variant="h6"
              component="p"
              sx={{ maxWidth: '46rem', mb: 2 }}
            >
              A collection of studies on insecticide-treated nets (ITNs) in
              Africa. It records how each net was made and kept, what happened
              to mosquitoes around it, and what happened to the people who slept
              under it.
            </Typography>
            <Button
              variant="contained"
              href={DATASET_URL}
              download
              sx={{ bgcolor: GREEN, '&:hover': { bgcolor: '#07582c' } }}
            >
              Download the dataset (CSV)
            </Button>
          </SectionPanel>

          <SectionPanel title="What CASTANet is">
            <Typography sx={{ maxWidth: '46rem', mb: 2 }}>
              CASTANet gathers results from published studies that tested ITNs
              in the field and in the lab. Each row ties together a study site
              and time, the net that was used, and one measured outcome.
            </Typography>
            <Typography sx={{ maxWidth: '46rem', mb: 3 }}>
              Vector Atlas answers where a vector is, how it behaves and whether
              it resists insecticides. CASTANet adds the next question: how well
              do ITNs work against it?
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
                gap: 2,
              }}
            >
              {FIGURES.map((f) => (
                <Box
                  key={f.label}
                  sx={{ borderLeft: `3px solid ${GREEN}`, pl: 2, py: 0.5 }}
                >
                  <Typography
                    component="p"
                    sx={{
                      fontSize: '1.75rem',
                      fontWeight: 700,
                      color: GREEN,
                      lineHeight: 1.1,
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
          </SectionPanel>

          <SectionPanel title="What each record contains">
            <Typography sx={{ maxWidth: '46rem', mb: 2 }}>
              The dataset has 388 columns, organised into four linked record
              types. Rows are connected by an observation reference and an ITN
              condition reference.
            </Typography>
            <Box
              component="ul"
              sx={{
                listStyle: 'none',
                p: 0,
                m: 0,
                borderLeft: `3px solid ${GREEN}`,
              }}
            >
              {RECORDS.map((r) => (
                <Box component="li" key={r.title} sx={{ pl: 2, pb: 1.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {r.title}
                  </Typography>
                  <Typography color="text.secondary">{r.text}</Typography>
                </Box>
              ))}
            </Box>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 2, maxWidth: '46rem' }}
            >
              Each row carries either a clinical (1,003 rows) or an
              entomological (867 rows) outcome, not both. The remaining 79 rows
              come from durability surveys and describe the net only.
            </Typography>
          </SectionPanel>

          <SectionPanel title="Coverage">
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 4,
              }}
            >
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Rows by country
                </Typography>
                <BarList
                  rows={BY_COUNTRY}
                  color={GREEN}
                  label="Rows by country"
                />
              </Box>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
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
                p: 1.5,
                maxWidth: '46rem',
                bgcolor: '#f5f7f6',
                borderLeft: `3px solid ${YELLOW}`,
              }}
            >
              <strong>Location precision.</strong> Every row has a country and
              93% have a named site. About 18% have exact point coordinates.
              Seventy-seven rows describe only the net and can be located at
              country level only.
            </Typography>
          </SectionPanel>

          <SectionPanel title="Questions the data can help answer">
            <Box
              component="ul"
              sx={{
                listStyle: 'none',
                p: 0,
                m: 0,
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 2.5,
              }}
            >
              {QUESTIONS.map((q) => (
                <Box
                  component="li"
                  key={q.title}
                  sx={{ borderLeft: `3px solid ${YELLOW}`, pl: 2 }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {q.title}
                  </Typography>
                  <Typography color="text.secondary">{q.text}</Typography>
                </Box>
              ))}
            </Box>
          </SectionPanel>

          <SectionPanel title="Download the data">
            <div id="download">
              <Typography sx={{ maxWidth: '46rem', mb: 2 }}>
                The validated dataset is a single CSV file. Each row is one
                observation, net and outcome. Filter by <em>type</em> to
                separate clinical from entomological rows.
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 2,
                  p: 2.5,
                  border: '1px solid #dbe3de',
                  borderRadius: 1,
                }}
              >
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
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
                  sx={{ bgcolor: GREEN, '&:hover': { bgcolor: '#07582c' } }}
                >
                  Download CSV
                </Button>
              </Box>
            </div>
          </SectionPanel>

          <SectionPanel title="Partners">
            <Typography sx={{ maxWidth: '46rem', mb: 2 }}>
              CASTANet is part of the Vector Atlas platform and is supported by
              the following organisations.
            </Typography>
            <Box
              component="ul"
              sx={{
                listStyle: 'none',
                p: 0,
                m: 0,
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(auto-fit, minmax(220px, 1fr))',
                },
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
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 1,
                      minHeight: 130,
                      p: 2.5,
                      border: '1px solid #dbe3de',
                      borderRadius: 1,
                      textDecoration: 'none',
                      color: 'inherit',
                      '&:hover': { borderColor: GREEN },
                    }}
                  >
                    <Box
                      component="img"
                      src={p.logo}
                      alt={p.name}
                      sx={{ maxWidth: 180, maxHeight: 64, height: 'auto' }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {p.role}
                    </Typography>
                  </Box>
                </li>
              ))}
            </Box>
          </SectionPanel>
        </Container>
      </main>
    </div>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return await getMessages(context);
}

export default Castanet;
