import InfoIcon from '@mui/icons-material/Info';
import DownloadIcon from '@mui/icons-material/Download';
import BarChartIcon from '@mui/icons-material/BarChart';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import { useTranslations } from 'next-intl';
import { SidebarItem } from '../about/aboutSidebar';

const green = '#2e7d32';

// A hook, so the labels follow the selected language
export function useCastanetSidebarItems(): SidebarItem[] {
  const t = useTranslations('AboutSidebar');

  return [
    {
      label: t('overview'),
      icon: <InfoIcon sx={{ color: green }} fontSize="small" />,
      to: 'castanet-overview',
    },
    {
      label: t('download'),
      icon: <DownloadIcon sx={{ color: green }} fontSize="small" />,
      to: 'castanet-download',
    },
    {
      label: t('statistics'),
      icon: <BarChartIcon sx={{ color: green }} fontSize="small" />,
      to: 'castanet-statistics',
    },
    {
      label: t('partners'),
      icon: <HandshakeOutlinedIcon sx={{ color: green }} fontSize="small" />,
      to: 'castanet-partners',
    },
  ];
}
