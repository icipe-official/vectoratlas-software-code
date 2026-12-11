import { useEffect, useState } from 'react';
import {
  Box,
  Divider,
  IconButton,
  Link,
  Tooltip,
  Typography,
} from '@mui/material';
import ThunderstormIcon from '@mui/icons-material/Thunderstorm';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import { DetailedOccurrence } from '../../../state/map/mapSlice';
import { getOrganizationLogoUrl } from '../../../api/organizationApi';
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

// Label + value pair used for every row in the card.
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
        gridTemplateColumns: '120px 1fr',
        columnGap: 1.5,
        alignItems: 'baseline',
        py: 0.5,
      }}
    >
      <Typography
        sx={{
          color: 'primary.main',
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: 0.3,
        }}
      >
        {label}
      </Typography>
      <Typography
        component="div"
        sx={{ fontSize: 14, wordBreak: 'break-word' }}
      >
        {children}
      </Typography>
    </Box>
  );
}

// Footer block: the logo of the organization that owns the dataset.
// If the image is missing or fails to load, LogoThumb shows initials.
function OrganizationFooter({
  organization,
  providedBy,
}: {
  organization: OrganizationInfo;
  providedBy: string;
}) {
  const logoUrl = getOrganizationLogoUrl(organization.logo);
  const website = safeWebsite(organization.website);
  const [src, setSrc] = useState<string | null>(null);

  // Probe the image first so a broken URL falls back to initials instead of
  // a broken-image icon.
  useEffect(() => {
    let cancelled = false;
    if (!isSafeImageSrc(logoUrl)) {
      setSrc(null);
      return;
    }
    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => !cancelled && setSrc(logoUrl);
    probe.onerror = () => !cancelled && setSrc(null);
    probe.src = logoUrl;
    return () => {
      cancelled = true;
    };
  }, [logoUrl]);

  const logo = (
    <LogoThumb src={src} name={organization.name} width={120} height={60} />
  );

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
      {website ? (
        <Link
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          underline="none"
          sx={{ display: 'flex' }}
        >
          {logo}
        </Link>
      ) : (
        logo
      )}
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: 11,
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            color: 'text.secondary',
          }}
        >
          {providedBy}
        </Typography>
        <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
          {organization.name}
        </Typography>
      </Box>
    </Box>
  );
}

export default function DetailedData({ data }: { data: DetailedOccurrence }) {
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
  ]
    .filter(Boolean)
    .join(' · ');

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

  return (
    <Box sx={{ p: 2 }}>
      {/* Title */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 1,
          mb: 1.5,
        }}
      >
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}
        >
          {speciesName && (
            <Typography
              sx={{ fontStyle: 'italic', fontSize: 18, fontWeight: 600 }}
            >
              Anopheles {speciesName}
            </Typography>
          )}
          {season?.toLowerCase() === 'rainy' ? (
            <ThunderstormIcon sx={{ fontSize: '1.2rem' }} />
          ) : season?.toLowerCase() === 'dry' ? (
            <WbSunnyIcon sx={{ fontSize: '1.2rem' }} />
          ) : null}
        </Box>

        {dateLabel && (
          <Box
            sx={{
              flexShrink: 0,
              px: 1,
              py: 0.25,
              borderRadius: 1,
              bgcolor: brand.greenTint,
              border: `1px solid ${brand.border}`,
              fontSize: 13,
              fontWeight: 600,
              color: brand.green,
            }}
          >
            {dateLabel}
          </Box>
        )}
      </Box>

      {/* Record details */}
      <DetailRow label={t('detailedData.samplingMethod')}>
        {samplingMethod || 'N/A'}
      </DetailRow>
      {dataTypes && <DetailRow label="Type">{dataTypes}</DetailRow>}

      <Divider sx={{ my: 1.5 }} />

      {/* Source: always visible, no dropdown */}
      <Typography
        sx={{
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.8,
          color: 'text.secondary',
          mb: 0.5,
        }}
      >
        {t('detailedData.source')}
      </Typography>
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
          <Typography component="span" sx={{ color: 'text.secondary' }}>
            {t('detailedData.noCitation')}
          </Typography>
        )}
      </DetailRow>

      {/* Record ID with copy button */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
        <Typography
          sx={{ color: 'primary.main', fontSize: 12, fontWeight: 600 }}
        >
          {t('detailedData.id')}:
        </Typography>
        <Typography
          variant="caption"
          sx={{ color: 'text.secondary', wordBreak: 'break-all' }}
        >
          {data.id}
        </Typography>
        <Tooltip
          title={copied ? t('detailedData.copied') : t('detailedData.copyId')}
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

      {/* Footer: organization logo at the bottom of the card */}
      {organization && (
        <>
          <Divider sx={{ my: 2 }} />
          <OrganizationFooter
            key={organization.id}
            organization={organization}
            providedBy={t('detailedData.providedBy')}
          />
        </>
      )}
    </Box>
  );
}
