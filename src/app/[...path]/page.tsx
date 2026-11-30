import Site,{titles} from '@/components/Site';
type Props={params:Promise<{path:string[]}>,searchParams:Promise<{category?:string,q?:string}>};
export async function generateMetadata({params}:Props){const {path}=await params;return {title:(path[1]?.replaceAll('-',' ')||titles[path[0]]||'Page')+' | SIM One Fashion'}}
export default async function Page({params,searchParams}:Props){const [{path},query]=await Promise.all([params,searchParams]);return <Site parts={path} filter={query.category} search={query.q}/>}
