import InfoIcon from '@mui/icons-material/Info';
import DownloadIcon from '@mui/icons-material/Download';
import BarChartIcon from '@mui/icons-material/BarChart';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import { SidebarItem } from '../about/aboutSidebar';

const green = '#2e7d32';

export const castanetSidebarItems: SidebarItem[] = [
  {
    label: 'Overview',
    icon: <InfoIcon sx={{ color: green }} fontSize="small" />,
    to: 'castanet-overview',
  },
  {
    label: 'Download',
    icon: <DownloadIcon sx={{ color: green }} fontSize="small" />,
    to: 'castanet-download',
  },
  {
    label: 'Statistics',
    icon: <BarChartIcon sx={{ color: green }} fontSize="small" />,
    to: 'castanet-statistics',
  },
  {
    label: 'Partners',
    icon: <HandshakeOutlinedIcon sx={{ color: green }} fontSize="small" />,
    to: 'castanet-partners',
  },
];
