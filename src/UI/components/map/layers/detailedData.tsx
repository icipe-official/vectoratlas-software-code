import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Link,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import ThunderstormIcon from '@mui/icons-material/Thunderstorm';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { DetailedOccurrence } from '../../../state/map/mapSlice';
import {
  Organization,
  fetchOrganizations,
  getOrganizationLogoUrl,
} from '../../../api/organizationApi';
import LogoThumb from '../../organization/LogoThumb';
import { brand } from '../../organization/organizationUi';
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
const isSafeImageSrc = (value?: string | null): value is string =>
  !!value &&
  (/^https?:\/\//i.test(value) ||
    (value.startsWith('/') && !value.startsWith('//')));

const logoSrc = (logo?: string | null): string | null => {
  const url = getOrganizationLogoUrl(logo);
  return isSafeImageSrc(url) ? url : null;
};

// The organization list is fetched once and shared by every card, so many
// overlapping points never trigger more than one request.
let organizationsCache: Promise<Organization[]> | null = null;
const loadOrganizations = (): Promise<Organization[]> => {
  if (!organizationsCache) {
    organizationsCache = fetchOrganizations().catch((error) => {
      organizationsCache = null;
      throw error;
    });
  }
  return organizationsCache;
};

// A white bordered section with a green accent edge.
function Section({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <Box
      sx={{
        bgcolor: '#fff',
        border: `1px solid ${brand.border}`,
        borderLeft: `4px solid ${brand.green}`,
        borderRadius: 1.5,
        px: 1.75,
        py: 1.25,
        minWidth: 0,
      }}
    >
      {title && (
        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 1.1,
            textTransform: 'uppercase',
            color: brand.green,
            mb: 0.75,
          }}
        >
          {title}
        </Typography>
      )}
      {children}
    </Box>
  );
}

// Label + value on one row. minWidth: 0 lets long values wrap.
function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '64px minmax(0, 1fr)',
        columnGap: 1.5,
        alignItems: 'baseline',
        py: 0.4,
      }}
    >
      <Typography
        sx={{ color: 'text.secondary', fontSize: 12, fontWeight: 600 }}
      >
        {label}
      </Typography>
      <Typography
        component="div"
        sx={{ fontSize: 14, overflowWrap: 'anywhere' }}
      >
        {children}
      </Typography>
    </Box>
  );
}

// Floating popup over the map with the organization's details.
function OrganizationDialog({
  open,
  onClose,
  organization,
}: {
  open: boolean;
  onClose: () => void;
  organization: OrganizationInfo;
}) {
  const t = useTranslations('MapPage');
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const [full, setFull] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setLoading(true);
    loadOrganizations()
      .then((list) => {
        if (!cancelled) {
          setFull(list.find((o) => o.id === organization.id) ?? null);
        }
      })
      .catch(() => {
        // Fall back to what the record already carries.
        if (!cancelled) setFull(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, organization.id]);

  const name = full?.name ?? organization.name;
  const logo = full?.logo ?? organization.logo;
  const website = safeWebsite(full?.website ?? organization.website);
  const acknowledgement = full?.acknowledgement;
  const terms = full?.terms_and_conditions;

  const block = (heading: string, text: string) => (
    <Box sx={{ mt: 2 }}>
      <Typography
        sx={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 1.1,
          textTransform: 'uppercase',
          color: brand.green,
          mb: 0.5,
        }}
      >
        {heading}
      </Typography>
      <Typography
        sx={{
          fontSize: 14,
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          maxHeight: 180,
          overflowY: 'auto',
        }}
      >
        {text}
      </Typography>
    </Box>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={fullScreen}
      aria-labelledby="organization-dialog-title"
      PaperProps={{ sx: { borderRadius: fullScreen ? 0 : 3 } }}
    >
      <DialogTitle
        id="organization-dialog-title"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          color: brand.green,
          borderBottom: `1px solid ${brand.border}`,
        }}
      >
        <span>{t('detailedData.organizationDetails')}</span>
        <IconButton
          onClick={onClose}
          aria-label={t('detailedData.close')}
          size="small"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2.5 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            flexWrap: 'wrap',
            mt: 2,
          }}
        >
          <LogoThumb src={logoSrc(logo)} name={name} width={160} height={80} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: 20, fontWeight: 600 }}>
              {name}
            </Typography>
            {website && (
              <Link
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                underline="hover"
                sx={{ fontSize: 14, overflowWrap: 'anywhere' }}
              >
                {website}
              </Link>
            )}
          </Box>
        </Box>

        {loading && (
          <Typography sx={{ mt: 2, color: 'text.secondary', fontSize: 13 }}>
            {t('detailedData.loading')}
          </Typography>
        )}
        {acknowledgement &&
          block(t('detailedData.acknowledgement'), acknowledgement)}
        {terms && block(t('detailedData.termsAndConditions'), terms)}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="contained">
          {t('detailedData.close')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function OrganizationBlock({
  organization,
  detailsLabel,
}: {
  organization: OrganizationInfo;
  detailsLabel: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <LogoThumb
          src={logoSrc(organization.logo)}
          name={organization.name}
          width={120}
          height={60}
        />
        <Button
          size="small"
          variant="outlined"
          onClick={() => setOpen(true)}
          sx={{
            textTransform: 'none',
            borderRadius: 5,
            transition: 'all 0.2s ease-in-out',
            '&:hover': {
              backgroundColor: 'primary.main',
              color: 'primary.contrastText',
              borderColor: 'primary.main',
              transform: 'translateY(-2px)',
              boxShadow: 2,
            },
            '&:active': {
              transform: 'scale(0.97)',
              boxShadow: 0,
            },
            '&:focus-visible': {
              outline: '2px solid',
              outlineColor: 'primary.main',
              outlineOffset: 2,
            },
          }}
        >
          {detailsLabel}
        </Button>
      </Box>
      <OrganizationDialog
        open={open}
        onClose={() => setOpen(false)}
        organization={organization}
      />
    </>
  );
}

interface DetailedDataProps {
  data: DetailedOccurrence;
  // Rendered at the bottom of the card (the drawer puts the Edit button here).
  footer?: React.ReactNode;
}

export default function DetailedData({ data, footer }: DetailedDataProps) {
  const t = useTranslations('MapPage');
  const [copied, setCopied] = useState(false);

  const season = data.bionomics?.season_given || data.bionomics?.season_calc;
  const speciesName = data.recorded_species?.species;
  const samplingMethod = data.sample?.sampling_occurrence_1;
  const reference = data.reference || {};
  const organization = data.organization;

  // "3/2007" when both exist, just the year otherwise (no stray slash).
  const dateLabel = [data.month_start, data.year_start]
    .filter(Boolean)
    .join('/');

  const dataTypes = [
    data.bionomics?.adult_data ? 'Adult' : null,
    data.bionomics?.larval_site_data ? 'Larval' : null,
  ].filter(Boolean) as string[];

  const citationHref = reference.citation
    ? reference.citation.startsWith('http')
      ? reference.citation
      : `https://doi.org/${reference.citation}`
    : null;

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(String(data.id));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard not available (e.g. non-secure context): ignore.
    }
  };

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
    <Box
      sx={{
        p: 1.5,
        minWidth: 0,
        boxSizing: 'border-box',
        // The drawer sets white-space: nowrap, which every child inherits.
        // Reset it so titles and citations wrap inside the card.
        whiteSpace: 'normal',
      }}
    >
      {/* One card per point, so neighbouring points are clearly separate */}
      <Box
        sx={{
          border: `1px solid ${brand.green}`,
          borderRadius: 2,
          overflow: 'hidden',
          bgcolor: '#f9fbfa',
          boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
        }}
      >
        <Box sx={{ display: 'grid', gap: 1.25, p: 1.25 }}>
          {/* Header: species name (wraps) and the date chip */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 1.5,
              bgcolor: '#fff',
              border: `1px solid ${brand.border}`,
              borderTop: `4px solid ${brand.green}`,
              borderRadius: 1.5,
              px: 1.75,
              py: 1.5,
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                flex: 1,
                minWidth: 0,
              }}
            >
              {speciesName && (
                <Typography
                  sx={{
                    fontStyle: 'italic',
                    fontSize: 20,
                    fontWeight: 600,
                    lineHeight: 1.25,
                    color: brand.green,
                    minWidth: 0,
                    overflowWrap: 'anywhere',
                  }}
                >
                  Anopheles {speciesName}
                </Typography>
              )}
              {season?.toLowerCase() === 'rainy' ? (
                <ThunderstormIcon
                  sx={{ fontSize: '1.2rem', color: 'text.secondary' }}
                />
              ) : season?.toLowerCase() === 'dry' ? (
                <WbSunnyIcon
                  sx={{ fontSize: '1.2rem', color: 'text.secondary' }}
                />
              ) : null}
            </Box>

            {dateLabel && (
              <Box
                sx={{
                  flexShrink: 0,
                  ml: 'auto',
                  mt: '2px',
                  px: 1.25,
                  py: 0.25,
                  borderRadius: 5,
                  border: `1px solid ${brand.green}`,
                  bgcolor: brand.greenTint,
                  color: brand.green,
                  fontSize: 13,
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                }}
              >
                {dateLabel}
              </Box>
            )}
          </Box>

          {/* Section 1: sampling method, label and value on one line */}
          <Section>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'baseline',
                flexWrap: 'wrap',
                columnGap: 1.5,
                rowGap: 0.5,
              }}
            >
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: 1.1,
                  textTransform: 'uppercase',
                  color: brand.green,
                }}
              >
                {t('detailedData.samplingMethod')}
              </Typography>
              <Typography
                sx={{
                  fontSize: 15,
                  fontWeight: 500,
                  overflowWrap: 'anywhere',
                }}
              >
                {samplingMethod || 'N/A'}
              </Typography>
              {dataTypes.map((type) => (
                <Box
                  key={type}
                  sx={{
                    px: 1,
                    py: 0.1,
                    borderRadius: 5,
                    border: `1px solid ${brand.border}`,
                    fontSize: 12,
                    color: 'text.secondary',
                  }}
                >
                  {type}
                </Box>
              ))}
            </Box>
          </Section>

          {/* Section 2: source */}
          <Section title={t('detailedData.source')}>
            <DetailRow label={t('detailedData.author')}>
              {reference.author || 'Unknown'}
            </DetailRow>
            <DetailRow label={t('detailedData.year')}>
              {reference.year || 'N/A'}
            </DetailRow>
            <DetailRow label={t('detailedData.citation')}>
              {citationHref ? (
                <Link
                  href={citationHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  underline="always"
                  color="primary"
                >
                  {reference.citation}
                </Link>
              ) : (
                <Typography
                  component="span"
                  sx={{ color: 'text.secondary', fontSize: 14 }}
                >
                  {t('detailedData.noCitation')}
                </Typography>
              )}
            </DetailRow>
          </Section>

          {/* Dataset section: title and ID */}
          <Section title={t('detailedData.dataset')}>
            <DetailRow label={t('detailedData.id')}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Typography
                  component="span"
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    fontFamily: 'monospace',
                    fontSize: 12,
                    color: 'text.secondary',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {data.id}
                </Typography>
                <Tooltip
                  title={
                    copied ? t('detailedData.copied') : t('detailedData.copyId')
                  }
                >
                  <IconButton
                    size="small"
                    onClick={copyId}
                    aria-label={t('detailedData.copyId')}
                  >
                    {copied ? (
                      <CheckIcon sx={{ fontSize: 16 }} />
                    ) : (
                      <ContentCopyIcon sx={{ fontSize: 16 }} />
                    )}
                  </IconButton>
                </Tooltip>
              </Box>
            </DetailRow>
          </Section>

          {/* Organization section: provider and organization logo */}
          {organization && (
            <Section title={t('detailedData.providedBy')}>
              <OrganizationBlock
                key={organization.id}
                organization={organization}
                detailsLabel={t('detailedData.moreDetails')}
              />
            </Section>
          )}

          {footer && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
              {footer}
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}
