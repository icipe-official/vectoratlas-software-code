/**
 * Formats a raw GeoServer layer name/title for display in the species
 * overlays panel, following scientific naming conventions: underscores
 * become spaces and Anopheles layers get the "An." genus abbreviation.
 * Non-Anopheles names are cleaned but left without the prefix.
 */
export const formatSpeciesLayerLabel = (raw: string): string => {
  const cleaned = raw.replace(/_/g, ' ').trim();
  if (/^anopheles\b/i.test(cleaned)) {
    return cleaned.replace(/^anopheles\s+/i, 'An. ');
  }
  if (/^an\s/i.test(cleaned)) {
    return cleaned.replace(/^an\s+/i, 'An. ');
  }
  return cleaned;
};
