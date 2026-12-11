import { DetailedOccurrence } from '../../../state/map/mapSlice';
import { fetchOrganizations } from '../../../api/organizationApi';
import { act, fireEvent, screen } from '@testing-library/react';
import { render } from '../../../test_config/render';
import DetailedData from './detailedData';

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock('../../../api/organizationApi', () => ({
  fetchOrganizations: jest.fn(),
  getOrganizationLogoUrl: jest.fn((logo) => logo),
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
  const createData = (): DetailedOccurrence => ({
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
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows all regular data correctly', () => {
    render(<DetailedData data={createData()} />);

    expect(screen.getByText('Anopheles gambaie')).toBeInTheDocument();
    expect(screen.getByText('7/1990')).toBeInTheDocument();
    expect(screen.getByText('HRI')).toBeInTheDocument();
    expect(screen.getByText('Test Author')).toBeInTheDocument();
    expect(screen.getByText('Test citation')).toBeInTheDocument();
    expect(screen.getByText('1989')).toBeInTheDocument();
    expect(screen.getByText('123')).toBeInTheDocument();
  });

  it('shows adult data correctly', () => {
    render(<DetailedData data={createData()} />);

    expect(screen.getByText('Adult')).toBeInTheDocument();
    expect(screen.queryByText('Larval')).not.toBeInTheDocument();
  });

  it('shows larval data correctly', () => {
    const data = createData();
    data.bionomics.adult_data = false;
    data.bionomics.larval_site_data = true;

    render(<DetailedData data={data} />);

    expect(screen.getByText('Larval')).toBeInTheDocument();
    expect(screen.queryByText('Adult')).not.toBeInTheDocument();
  });

  it('shows rainy data correctly', () => {
    render(<DetailedData data={createData()} />);

    expect(screen.getByText('Thunderstorm')).toBeInTheDocument();
    expect(screen.queryByText('WbSunny')).not.toBeInTheDocument();
  });

  it('shows dry data correctly', () => {
    const data = createData();
    data.bionomics.season_given = 'dry';

    render(<DetailedData data={data} />);

    expect(screen.getByText('WbSunny')).toBeInTheDocument();
    expect(screen.queryByText('Thunderstorm')).not.toBeInTheDocument();
  });

  it('shows the organization logo and opens its details dialog', async () => {
    const organization = {
      id: 'org-1',
      name: 'Test Organization',
      logo: 'https://example.org/organization-logos/logo.png',
      website: 'https://example.org',
      acknowledgement: 'Test acknowledgement',
      terms_and_conditions: 'Test terms and conditions',
    };

    (fetchOrganizations as jest.Mock).mockResolvedValue([organization]);

    const occurrence: DetailedOccurrence = {
      ...createData(),
      organization,
    };

    render(<DetailedData data={occurrence} />);

    const logo = screen.getByRole('img', {
      name: 'Test Organization logo',
    });

    expect(logo).toHaveAttribute('src', expect.stringContaining('logo.png'));

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'detailedData.moreDetails' })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const dialog = await screen.findByRole('dialog', {
      name: 'detailedData.organizationDetails',
    });

    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Test Organization')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'https://example.org/' })
    ).toHaveAttribute('target', '_blank');
    expect(await screen.findByText('Test acknowledgement')).toBeInTheDocument();
    expect(screen.getByText('Test terms and conditions')).toBeInTheDocument();
  });

  it('shows initials when no organization logo is available and opens its details', async () => {
    const organization = {
      id: 'org-2',
      name: 'Organization Without Logo',
      logo: null,
    };

    const occurrence: DetailedOccurrence = {
      ...createData(),
      organization,
    };

    render(<DetailedData data={occurrence} />);

    expect(screen.getByText('OW')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'detailedData.moreDetails' })
      );
      await Promise.resolve();
      await Promise.resolve();
    });

    const dialog = await screen.findByRole('dialog', {
      name: 'detailedData.organizationDetails',
    });

    expect(dialog).toBeInTheDocument();
    expect(
      screen.getByText('Organization Without Logo')
    ).toBeInTheDocument();
  });
});
