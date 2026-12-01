import { useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Grid,
  Link,
  Typography,
} from '@mui/material';
import ThunderstormIcon from '@mui/icons-material/Thunderstorm';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { DetailedOccurrence } from '../../../state/map/mapSlice';
import { getOrganizationLogoUrl } from '../../../api/organizationApi';
import { useTranslations } from 'next-intl';

type OrganizationInfo = NonNullable<DetailedOccurrence['organization']>;

// Only http(s) links are clickable, so an admin-entered value such as
// "javascript:..." can never become a link.
const safeWebsite = (value?: string | null): string | null => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.toString()
      : null;
  } catch {
    return null;
  }
};

// Absolute http(s) URLs, or a path on this site (the API logo route).
const isSafeImageSrc = (value?: string): value is string =>
  !!value &&
  (/^https?:\/\//i.test(value) ||
    (value.startsWith('/') && !value.startsWith('//')));

// Shows the logo of the organization that owns the dataset. If the image
// is missing or fails to load, the organization name is shown instead.
function OrganizationLogo({
  organization,
}: {
  organization: OrganizationInfo;
}) {
  const [logoFailed, setLogoFailed] = useState(false);
  const logoSrc = getOrganizationLogoUrl(organization.logo);
  const website = safeWebsite(organization.website);

  const content =
    isSafeImageSrc(logoSrc) && !logoFailed ? (
      <img
        src={logoSrc}
        alt={organization.name}
        title={organization.name}
        referrerPolicy="no-referrer"
        onError={() => setLogoFailed(true)}
        style={{
          display: 'block',
          maxHeight: 36,
          maxWidth: 140,
          objectFit: 'contain',
        }}
      />
    ) : (
      <Typography variant="caption" sx={{ fontWeight: 600 }}>
        {organization.name}
      </Typography>
    );

  if (!website) return content;

  return (
    <Link
      href={website}
      target="_blank"
      rel="noopener noreferrer"
      underline="hover"
      color="inherit"
    >
      {content}
    </Link>
  );
}

export default function DetailedData({ data }: { data: DetailedOccurrence }) {
  const t = useTranslations('MapPage');

  const season = data.bionomics?.season_given || data.bionomics?.season_calc;
  const speciesName = data.recorded_species?.species;
  const samplingMethod = data.sample?.sampling_occurrence_1;
  const reference = data.reference || {};
  const organization = data.organization;

  return (
    <Box>
      <Grid
        container
        alignItems="center"
        direction="row"
        justifyContent="space-between"
        p="6px"
      >
        {organization && (
          <Grid container sx={{ mb: 0.5 }}>
            <Grid item>
              <OrganizationLogo
                key={organization.id}
                organization={organization}
              />
            </Grid>
          </Grid>
        )}

        <Grid container direction="row" justifyContent="space-between">
          <Grid item>
            {speciesName && (
              <Typography sx={{ fontStyle: 'italic' }}>
                Anopheles {speciesName}
              </Typography>
            )}
          </Grid>

          <Grid item>
            {season?.toLowerCase() === 'rainy' ? (
              <ThunderstormIcon sx={{ fontSize: '1.3rem' }} />
            ) : season?.toLowerCase() === 'dry' ? (
              <WbSunnyIcon sx={{ fontSize: '1.3rem' }} />
            ) : null}
          </Grid>

          <Grid item>
            <Typography>
              {data.month_start}/{data.year_start}
            </Typography>
          </Grid>
        </Grid>

        <Grid container direction="row" justifyContent="space-between">
          <Grid item>
            <Typography
              display="inline"
              variant="inherit"
              color="primary"
              fontSize={12}
            >
              {t('detailedData.samplingMethod')}:
            </Typography>
            <Typography display="inline">{samplingMethod || 'N/A'}</Typography>
          </Grid>

          <Grid item>
            <Typography display="inline">
              {data.bionomics?.adult_data ? 'Adult ' : ''}
              {data.bionomics?.larval_site_data ? 'Larval' : ''}
            </Typography>
          </Grid>
        </Grid>

        <Grid container direction="row" justifyContent="space-between">
          <Grid item xs={12}>
            <Accordion
              disableGutters
              sx={{ margin: 0, padding: 0, boxShadow: 'none' }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                sx={{
                  margin: 0,
                  padding: 0,
                  minHeight: 0,
                  '& .MuiAccordionSummary-content': {
                    margin: 0,
                  },
                }}
              >
                <Typography
                  display="inline"
                  variant="inherit"
                  color="primary"
                  fontSize={12}
                >
                  {t('detailedData.source')}:
                </Typography>
              </AccordionSummary>

              <AccordionDetails>
                <Grid container direction="row" justifyContent="space-between">
                  <Grid item>
                    <Typography
                      display="inline"
                      variant="inherit"
                      color="primary"
                      fontSize={12}
                    >
                      {t('detailedData.author')}:
                    </Typography>
                    <Typography display="inline">
                      {reference.author || 'Unknown'}
                    </Typography>
                  </Grid>
                  <Grid item>
                    <Typography
                      display="inline"
                      variant="inherit"
                      color="primary"
                      fontSize={12}
                    >
                      {t('detailedData.year')}:
                    </Typography>
                    <Typography display="inline">
                      {reference.year || 'N/A'}
                    </Typography>
                  </Grid>
                </Grid>

                <Grid item>
                  <Typography
                    component="a"
                    href={
                      reference.citation
                        ? reference.citation.startsWith('http')
                          ? reference.citation
                          : `https://doi.org/${reference.citation}`
                        : '#'
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ color: 'primary.main', textDecoration: 'underline' }}
                  >
                    {reference.citation || 'No citation'}
                  </Typography>
                </Grid>
              </AccordionDetails>
            </Accordion>
          </Grid>
        </Grid>

        <Grid container direction="row" justifyContent="space-between">
          <Grid item>
            <Typography
              display="inline"
              variant="inherit"
              color="primary"
              fontSize={12}
            >
              {t('detailedData.id')}:
            </Typography>
            <Typography variant="caption" display="inline">
              {data.id}
            </Typography>
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
}
