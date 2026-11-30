import Markdown from 'react-markdown';
import { notFound } from 'next/navigation';
import { publicDb as db, sections, links, money, media } from '@/lib/studio';

import { StudioHome, StyleGuide } from './StudioEditorial';

export const titles:Record<string,string>={shop:'The collection',blog:'Studio journal',contact:'Contact the studio',...Object.fromEntries(Object.entries(sections).map(([key,[label]])=>[key,label]))};
const pathImages:Record<string,string>={'custom-clothing':'agbada','bulk-production':'workshop',academy:'academy',about:'workshop','48-hour-production':'kaftan'};
const details:Record<string,string[]>={'custom-clothing':['Choose your style','Confirm fabric and measurements','Approve your quotation','Fitting, finishing and delivery'],'bulk-production':['Share a design reference','Specify quantities and sizes','Agree on samples, quotation and dates','Production, quality checks and dispatch'],academy:['Men’s native wear and kaftan production','Pattern drafting and fabric cutting','Industrial sewing and finishing','Pricing and fashion business management']};
export default async function Site({parts=[],filter='',search=''}:{parts?:string[],filter?:string,search?:string}){
 const [page='home',slug]=parts;
 if(!titles[page]||parts.length>2||(slug&&!['shop','blog'].includes(page)))notFound();
 const [config,copy]=await Promise.all([db.from('business_settings').select('*').maybeSingle(),db.from('site_sections').select('section_key,published_content')]);
 const settings=config.data||{whatsapp_phone:'2348034150577'};const content=Object.fromEntries((copy.data||[]).map(r=>[r.section_key,r.published_content]));
 const [title,description]=sections[page as keyof typeof sections]||[titles[page],''];
 const heading=content[page]?.title||title, text=content[page]?.description||description;
 const contact=(message:string)=>settings.whatsapp_phone?'https://wa.me/'+settings.whatsapp_phone+'?text='+encodeURIComponent(message):'/contact';
 let body;
 if(page==='home')body=<StudioHome copy={content}/>;
 else if(page==='shop'||page==='blog'){
 const shop=page==='shop',table=shop?'products':'blog_posts',catTable=shop?'product_categories':'blog_categories';
 const cats=(await db.from(catTable).select('id,name').order('name')).data||[];
 let query=db.from(table).select('*').eq('status','published');if(!shop)query=query.lte('publish_at',new Date().toISOString());if(slug)query=query.eq('slug',slug);
 const result=await query.order(shop?'created_at':'publish_at',{ascending:false});if(result.error)throw new Error('Catalogue temporarily unavailable');
 const rows=(result.data||[]).filter(r=>(!filter||cats.some(c=>c.name===filter&&c.id===r.category_id))&&(!search||String(r.name||r.title).toLowerCase().includes(search.toLowerCase())));
 if(slug&&!rows.length)notFound();
 const showGuide = shop && !slug && !rows.length && !filter && !search;
 const categoryEnquiry = shop && !slug && !rows.length && filter && cats.some(c=>c.name===filter);
 body=<section className="inner tall listing">
   <h1>{slug?(rows[0].name||rows[0].title):heading}</h1>
   {!slug && (!showGuide || !shop) && <form className="filters">
     <input name="q" aria-label="Search" placeholder={shop?'Search the collection':'Search articles'} defaultValue={search}/>
     <select aria-label="Category" name="category" defaultValue={filter}><option value="">All categories</option>{cats.map(c=><option key={c.id}>{c.name}</option>)}</select>
     <button>Filter</button>
   </form>}
   {showGuide && <><p>Browse these style illustrations and ask the studio about current fabrics, prices and availability.</p><StyleGuide contact={contact}/></>}
   {categoryEnquiry && <p><a className="studioLink" href={contact('Hello SIM One Fashion, I’d like to ask about '+filter+'.')}>Ask about {filter}</a></p>}
   {!rows.length && !showGuide && !categoryEnquiry && <p>{search||filter?'No results match your selection.':'There are no journal entries yet.'}</p>}
   <div className={slug?'detail':'grid'}>{rows.map(r=><article key={r.id}>
     {(slug?(r.image_paths||[r.cover_image_path]):[r.image_paths?.[0]||r.cover_image_path]).filter(Boolean).map((im:string)=><img src={media(im)} alt={r.name||r.title} key={im}/>)}
     {!slug&&<h3><a href={'/'+page+'/'+r.slug}>{r.name||r.title}</a></h3>}
     <p>{shop?money(r.price_kobo):r.excerpt}</p>
     {slug&&<><div className="prose">{shop?r.description:<Markdown>{r.body?.text||''}</Markdown>}</div>
       {shop&&<a className="studioLink" href={contact('Hello SIM One, I am interested in '+r.name)}>Enquire about this piece</a>}
     </>}
   </article>)}</div>
 </section>
 }else if(page==='contact'){body=<section className="inner tall"><small>SIM One Fashion</small><h1>Contact the studio.</h1><p>{settings.address||'Jos, Plateau State, Nigeria.'}</p>{settings.whatsapp_phone&&<a className="btn" href={contact('Hello SIM One Fashion')}>Chat on WhatsApp</a>} {settings.email&&<p><a href={'mailto:'+settings.email}>{settings.email}</a></p>}{settings.phone&&<p><a href={'tel:'+settings.phone}>{settings.phone}</a></p>}{!settings.whatsapp_phone&&!settings.email&&!settings.phone&&<p>Direct enquiry details are awaiting confirmation.</p>}</section>}
 else {
   const programmes = page === 'academy'
     ? (await db.from('academy_programmes').select('*').eq('status','published')).data || []
     : [];
   const photo = page === 'academy' || page === 'bulk-production' ? pathImages[page] : null;
   const action = {
     'custom-clothing': 'Discuss a custom order',
     'bulk-production': 'Request a production quote',
     academy: 'Ask about joining',
     '48-hour-production': 'Check your order’s eligibility',
     about: 'Contact the studio',
   }[page] || 'Contact the studio';
   body = <>
     <section className={'inner serviceIntro service-'+page}>
       <div>
         <h1>{heading}</h1><p>{text}</p>
         <a className="studioLink" href={contact('Hello SIM One, I would like information about '+page.replaceAll('-',' '))}>{action}</a>
       </div>
       {photo && <figure><img src={'/studio/'+photo+'.webp'} alt={page==='academy'?'Illustration of a sewing lesson':'Illustration of fabric cutting'}/><figcaption>Illustration</figcaption></figure>}
       {details[page] && <div className="serviceSteps">
         <h2>{page==='academy'?'What you’ll practise':page==='bulk-production'?'What to have ready':'How a custom order works'}</h2>
         {page==='bulk-production'
           ? <ul>{['Your design references','Quantities and size breakdown','Fabric requirements','Destination and target delivery date'].map(x=><li key={x}>{x}</li>)}</ul>
           : <ol>{details[page].map(x=><li key={x}>{x}</li>)}</ol>}
       </div>}
     </section>
     {programmes.map(p=><section className="inner" key={p.id}><h2>{p.title}</h2><p>{p.description}</p><p>{money(p.fee_kobo)} · {p.registration_details}</p><a className="studioLink" href={contact('I want to register for '+p.title)}>Ask about registration</a></section>)}
   </>;
 }
 return <div className="studio">
   {settings.announcement&&<aside>{settings.announcement}</aside>}
   <header className="studioHeader">
     <a className="word" href="/" aria-label="SIM One Fashion home">SIM ONE <b>FASHION</b></a>
     <nav aria-label="Main navigation">{links.filter(([,href])=>href!=='/blog').map(([label,href])=><a key={href} href={href} aria-current={'/'+page===href?'page':undefined}>{label}</a>)}</nav>
     <a className="headerContact" href={contact('Hello SIM One Fashion')}>{settings.whatsapp_phone?'WhatsApp':'Contact'}</a>
   </header>
   <main>{body}</main>
   <footer className="studioFooter">
     <div><a className="word" href="/">SIM ONE <b>FASHION</b></a><p>Jos, Plateau State, Nigeria</p></div>
     <nav aria-label="Footer navigation">{[['About','/about'],['Contact','/contact'],['Journal','/blog'],['48-hour production','/48-hour-production'],['Staff login','/admin']].map(([label,href])=><a key={href} href={href}>{label}</a>)}</nav>
   </footer>
 </div>;
}
