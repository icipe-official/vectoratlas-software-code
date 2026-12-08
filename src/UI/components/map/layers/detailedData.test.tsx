import { DetailedOccurrence } from '../../../state/map/mapSlice';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { fetchOrganizations } from '../../../api/organizationApi';
import { render as renderWithProviders } from '../../../test_config/render';
import DetailedData from './detailedData';

jest.mock('../../../api/organizationApi', () => ({
  fetchOrganizations: jest.fn(),
  getOrganizationLogoUrl: (logo: string | null | undefined) => logo,
}));

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock(
  '@mui/icons-material/Thunderstorm',
  () =>
    function MockThunderstormIcon() {
      return <div>Thunderstorm</div>;
    }
);
jest.mock(
  '@mui/icons-material/WbSunny',
  () =>
    function MockWbSunnyIcon() {
      return <div>WbSunny</div>;
    }
);

describe('DetailedData', () => {
  const data: DetailedOccurrence = {
    id: '123',
    year_start: 1990,
    month_start: 7,
    binary_presence: '1',
    sample: {
      sampling_occurrence_1: 'HRI',
    },
    recorded_species: {
      species: 'gambaie',
    },
    reference: {
      author: 'Test Author',
      year: 1989,
      citation: 'Test citation',
    },
    bionomics: {
      adult_data: true,
      larval_site_data: false,
      season_given: 'Rainy',
      season_calc: null,
    },
  };

  it('shows all regular data correctly', () => {
    renderWithProviders(<DetailedData data={data} />);
    expect(screen.getByText('Anopheles gambaie')).toBeInTheDocument();
    expect(screen.getByText('7/1990')).toBeInTheDocument();
    expect(screen.getByText('HRI')).toBeInTheDocument();
    expect(screen.getByText('Test Author')).toBeInTheDocument();
    expect(screen.getByText('Test citation')).toBeInTheDocument();
    expect(screen.getByText('1989')).toBeInTheDocument();
    expect(screen.getByText('123')).toBeInTheDocument();
  });

  it('shows adult data correctly', () => {
    renderWithProviders(<DetailedData data={data} />);
    expect(screen.getByText('Adult')).toBeInTheDocument();
    expect(screen.queryByText('Larval')).not.toBeInTheDocument();
  });

  it('shows larval data correctly', () => {
    data.bionomics.adult_data = false;
    data.bionomics.larval_site_data = true;
    renderWithProviders(<DetailedData data={data} />);
    expect(screen.getByText('Larval')).toBeInTheDocument();
    expect(screen.queryByText('Adult')).not.toBeInTheDocument();
  });

  it('shows rainy data correctly', () => {
    renderWithProviders(<DetailedData data={data} />);
    expect(screen.getByText('Thunderstorm')).toBeInTheDocument();
    expect(screen.queryByText('WbSunny')).not.toBeInTheDocument();
  });

  it('shows dry data correctly', () => {
    data.bionomics.season_given = 'dry';
    renderWithProviders(<DetailedData data={data} />);
    expect(screen.getByText('WbSunny')).toBeInTheDocument();
    expect(screen.queryByText('Thunderstorm')).not.toBeInTheDocument();
  });

  it('shows the organization logo and website in its details dialog', async () => {
    const organization = {
      id: 'org-1',
      name: 'Test Organization',
      logo: 'https://example.org/organization-logos/logo.png',
      website: 'https://example.org',
    };

    (fetchOrganizations as jest.Mock).mockResolvedValue([organization]);

    const occurrence: DetailedOccurrence = {
      ...data,
      organization,
    };

    renderWithProviders(<DetailedData data={occurrence} />);

    const logo = screen.getByRole('img', {
      name: 'Test Organization logo',
    });
    expect(logo).toHaveAttribute('src', expect.stringContaining('logo.png'));

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', {
          name: 'detailedData.moreDetails',
        })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(await screen.findAllByText('Test Organization')).toHaveLength(2);

    const link = await screen.findByRole('link', {
      name: 'https://example.org/',
    });
    expect(link).toHaveAttribute('href', 'https://example.org/');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('shows organization initials when no logo is available', () => {
    const occurrence: DetailedOccurrence = {
      ...data,
      organization: {
        id: 'org-2',
        name: 'Organization Without Logo',
        logo: null,
      },
    };

    renderWithProviders(<DetailedData data={occurrence} />);

    expect(screen.getByText('OW')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
