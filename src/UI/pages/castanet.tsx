import { GetServerSidePropsContext } from 'next';
import About from './about';
import { getMessages } from '../utils/localization';

function CastanetPage(): JSX.Element {
  return <About initialView="castanet" />;
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return await getMessages(context);
}

export default CastanetPage;
