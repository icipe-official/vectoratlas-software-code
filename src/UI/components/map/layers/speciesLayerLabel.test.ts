import { formatSpeciesLayerLabel } from './speciesLayerLabel';

describe('formatSpeciesLayerLabel', () => {
  it('prefixes bare species epithets served by GeoServer with An.', () => {
    expect(formatSpeciesLayerLabel('gambiae')).toBe('An. gambiae');
    expect(formatSpeciesLayerLabel('gambiae_complex')).toBe(
      'An. gambiae complex'
    );
  });

  it('normalizes existing Anopheles genus names to the An. abbreviation', () => {
    expect(formatSpeciesLayerLabel('an_gambiae')).toBe('An. gambiae');
    expect(formatSpeciesLayerLabel('Anopheles_gambiae')).toBe('An. gambiae');
    expect(formatSpeciesLayerLabel('Anopheles gambiae complex')).toBe(
      'An. gambiae complex'
    );
  });

  it('does not double-prefix an existing genus abbreviation', () => {
    expect(formatSpeciesLayerLabel('An. gambiae')).toBe('An. gambiae');
    expect(formatSpeciesLayerLabel('Ae. albopictus')).toBe('Ae. albopictus');
  });
});
