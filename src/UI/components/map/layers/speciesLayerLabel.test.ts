import { formatSpeciesLayerLabel } from './speciesLayerLabel';

describe('formatSpeciesLayerLabel', () => {
  it('prefixes bare species epithets with An. and lowercases them', () => {
    expect(formatSpeciesLayerLabel('gambiae')).toBe('An. gambiae');
    expect(formatSpeciesLayerLabel('Gambiae_Complex')).toBe(
      'An. gambiae complex'
    );
    expect(formatSpeciesLayerLabel('gambiae_complex')).toBe(
      'An. gambiae complex'
    );
  });

  it('normalizes Anopheles genus names to An. with a lowercase epithet', () => {
    expect(formatSpeciesLayerLabel('an_gambiae')).toBe('An. gambiae');
    expect(formatSpeciesLayerLabel('Anopheles_Gambiae')).toBe('An. gambiae');
    expect(formatSpeciesLayerLabel('Anopheles Gambiae Complex')).toBe(
      'An. gambiae complex'
    );
  });

  it('keeps an existing genus but lowercases the epithet', () => {
    expect(formatSpeciesLayerLabel('An. Gambiae')).toBe('An. gambiae');
    expect(formatSpeciesLayerLabel('Ae. Albopictus')).toBe('Ae. albopictus');
  });
});
