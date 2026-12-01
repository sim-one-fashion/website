import Site, { titles } from '@/components/Site';

type QueryValue = string | string[] | undefined;
type Props = {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<{ category?: QueryValue; q?: QueryValue }>;
};

export async function generateMetadata({ params }: Props) {
  const { path } = await params;
  const title = path[1]?.replaceAll('-', ' ') || titles[path[0]] || 'Page';
  return { title: title + ' | SIM One Fashion' };
}

export default async function Page({ params, searchParams }: Props) {
  const [{ path }, query] = await Promise.all([params, searchParams]);
  const first = (value: QueryValue) => Array.isArray(value) ? value[0] : value;
  return <Site parts={path} filter={first(query.category)} search={first(query.q)} />;
}
