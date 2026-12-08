import { useEffect, useState, type ReactNode } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Link,
  Typography,
} from '@mui/material';
import ThunderstormIcon from '@mui/icons-material/Thunderstorm';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { DetailedOccurrence } from '../../../state/map/mapSlice';
import {
  Organization,
  fetchOrganizations,
  getOrganizationLogoUrl,
} from '../../../api/organizationApi';
import LogoThumb from '../../organization/LogoThumb';
import { useTranslations } from 'next-intl';

type OrganizationInfo = NonNullable<DetailedOccurrence['organization']>;

interface DetailedDataProps {
  data: DetailedOccurrence;
  footer?: ReactNode;
}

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

// Only http(s) links are clickable, so unsafe URLs cannot become links.
const isSafeImageSrc = (value?: string): value is string =>
  !!value &&
  (/^https?:\/\//i.test(value) ||
    (value.startsWith('/') && !value.startsWith('//')));

// Displays the dataset organization's logo, falling back to its name.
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

export default function DetailedData({ data, footer }: DetailedDataProps) {
  const t = useTranslations('MapPage');

  const season = data.bionomics?.season_given || data.bionomics?.season_calc;
  const speciesName = data.recorded_species?.species;
  const samplingMethod = data.sample?.sampling_occurrence_1;
  const reference = data.reference || {};

  const organization = data.organization;

  const [organizationDetailsOpen, setOrganizationDetailsOpen] = useState(false);
  const [fullOrganization, setFullOrganization] = useState<Organization | null>(
    null
  );
  const [organizationLoading, setOrganizationLoading] = useState(false);

  const organizationId = organization?.id;

  useEffect(() => {
    if (!organizationDetailsOpen || !organizationId) return undefined;

    let cancelled = false;

    setOrganizationLoading(true);

    fetchOrganizations()
      .then((organizations) => {
        if (!cancelled) {
          setFullOrganization(
            organizations.find((item) => item.id === organizationId) ?? null
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFullOrganization(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setOrganizationLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [organizationDetailsOpen, organizationId]);

  const organizationName = fullOrganization?.name ?? organization?.name ?? '';

  const organizationLogo = fullOrganization?.logo ?? organization?.logo ?? null;

  const organizationWebsite = safeWebsite(
    fullOrganization?.website ?? organization?.website
  );

  const acknowledgement = fullOrganization?.acknowledgement;
  const terms = fullOrganization?.terms_and_conditions;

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

        {organization && (
          <Grid
            container
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mt: 1 }}
          >
            <Grid item>
              <LogoThumb
                src={getOrganizationLogoUrl(organizationLogo) ?? null}
                name={organizationName}
                width={72}
                height={44}
              />
            </Grid>

            <Grid item xs>
              <Typography
                display="inline"
                variant="inherit"
                color="primary"
                fontSize={12}
              >
                {t('detailedData.providedBy')}:
              </Typography>
              <Typography>{organizationName}</Typography>

              <Button
                size="small"
                onClick={() => setOrganizationDetailsOpen(true)}
              >
                {t('detailedData.moreDetails')}
              </Button>
            </Grid>
          </Grid>
        )}

        {footer && (
          <Grid item xs={12} sx={{ mt: 1 }}>
            {footer}
          </Grid>
        )}
      </Grid>

      {organization && (
        <Dialog
          open={organizationDetailsOpen}
          onClose={() => setOrganizationDetailsOpen(false)}
          fullWidth
          maxWidth="sm"
          aria-labelledby="organization-details-title"
        >
          <DialogTitle id="organization-details-title">
            {t('detailedData.organizationDetails')}
          </DialogTitle>

          <DialogContent>
            {organizationLoading && (
              <Typography>{t('detailedData.loading')}</Typography>
            )}

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 2 }}>
              <LogoThumb
                src={getOrganizationLogoUrl(organizationLogo) ?? null}
                name={organizationName}
                width={96}
                height={56}
              />

              <Typography variant="h6">{organizationName}</Typography>
            </Box>

            {organizationWebsite && (
              <Box sx={{ mb: 2 }}>
                <Typography color="primary" fontSize={12}>
                  Website
                </Typography>
                <Link
                  href={organizationWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {organizationWebsite}
                </Link>
              </Box>
            )}

            {acknowledgement && (
              <Box sx={{ mb: 2 }}>
                <Typography color="primary" fontSize={12}>
                  {t('detailedData.acknowledgement')}
                </Typography>
                <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                  {acknowledgement}
                </Typography>
              </Box>
            )}

            {terms && (
              <Box sx={{ mb: 2 }}>
                <Typography color="primary" fontSize={12}>
                  {t('detailedData.termsAndConditions')}
                </Typography>
                <Typography sx={{ whiteSpace: 'pre-wrap' }}>{terms}</Typography>
              </Box>
            )}
          </DialogContent>

          <DialogActions>
            <Button onClick={() => setOrganizationDetailsOpen(false)}>
              {t('detailedData.close')}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Box>
  );
}
