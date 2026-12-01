import Markdown from 'react-markdown';
import { notFound } from 'next/navigation';
import { publicDb as db, sections, links, categories, money, media } from '@/lib/studio';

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
 if(page==='home')body=<><section className="hero"><div className="heroText"><small>Menswear studio · Jos, Nigeria</small><h1>{heading}</h1><p>{text}</p><div className="actions"><a className="btn" href="/shop">Explore the collection ↗</a><a href="/custom-clothing">Custom clothing →</a></div></div><img src="/studio/agbada.webp" alt="Ivory embroidered agbada on a tailor’s form"/></section><div className="ways">{[['Shop menswear','/shop'],['Produce with us','/bulk-production'],['Learn tailoring','/academy']].map(([t,h])=><a href={h} key={h}>{t} ↗</a>)}</div><section className="inner"><small>Selected styles</small><h2>The collection</h2><div className="grid">{['kaftan','senator','black-agbada'].map((im,i)=><a key={im} href={'/shop?category='+encodeURIComponent(categories[i])}><img src={'/studio/'+im+'.webp'} alt={categories[i]}/><h3>{categories[i]} ↗</h3></a>)}</div></section>{['bulk-production','academy'].map((key,i)=><section key={key} className={'feature f'+i}><img src={'/studio/'+pathImages[key]+'.webp'} alt={i?'Training at a sewing machine':'Fabric cutting in the workshop'}/><div><small>{i?'SIM One Fashion Academy':'Garment production'}</small><h2>{content[key]?.title||sections[key as keyof typeof sections][0]}</h2><p>{content[key]?.description||sections[key as keyof typeof sections][1]}</p><a href={'/'+key}>{i?'Explore the academy':'Discuss a production run'} →</a></div></section>)}<section className="inner call"><h2>Need a piece sooner?</h2><a href="/48-hour-production">Check 48-hour production eligibility ↗</a></section><section className="inner"><h2>Studio journal</h2><a href="/blog">Read news and updates →</a></section></>;
 else if(page==='shop'||page==='blog'){
 const shop=page==='shop',table=shop?'products':'blog_posts',catTable=shop?'product_categories':'blog_categories';
 const cats=(await db.from(catTable).select('id,name').order('name')).data||[];
 let query=db.from(table).select('*').eq('status','published');if(!shop)query=query.lte('publish_at',new Date().toISOString());if(slug)query=query.eq('slug',slug);
 const result=await query.order(shop?'created_at':'publish_at',{ascending:false});if(result.error)throw new Error('Catalogue temporarily unavailable');
 const term = search.trim().toLowerCase();
 const rows = (result.data || []).filter(row => slug || (
   (!filter || cats.some(category => category.name === filter && category.id === row.category_id))
   && (!term || (shop ? row.name : [row.title, row.excerpt].join(' ')).toLowerCase().includes(term))
 ));
 if(slug&&!rows.length)notFound();
 const categoryId = !shop && slug ? rows[0].category_id : null;
 const related = categoryId ? (await db.from('blog_posts').select('title,slug')
   .eq('category_id',categoryId).eq('status','published')
   .lte('publish_at',new Date().toISOString()).neq('slug',slug)
   .order('publish_at',{ascending:false}).limit(3)).data || [] : [];
 body=<section className="inner tall"><small>{shop?'Menswear':'News and updates'}</small><h1>{slug?(rows[0].name||rows[0].title):heading}</h1>{!slug&&<form className="filters"><input name="q" aria-label="Search" placeholder={shop?'Search the collection':'Search articles'} defaultValue={search}/><select aria-label="Category" name="category" defaultValue={filter}><option value="">All categories</option>{cats.map(c=><option key={c.id}>{c.name}</option>)}</select><button>Filter</button></form>}{!rows.length&&<p>{search||filter?'No published entries match your selection.':shop?'Contact the studio for current availability.':'Studio updates will appear here.'}</p>}<div className={slug?'detail':'grid'}>{rows.map(r=><article key={r.id}>{(slug?(r.image_paths||[r.cover_image_path]):[r.image_paths?.[0]||r.cover_image_path]).filter(Boolean).map((im:string)=><img src={media(im)} alt={r.name||r.title} key={im}/>)}{!slug&&<h3><a href={'/'+page+'/'+r.slug}>{r.name||r.title} ↗</a></h3>}<p>{shop?money(r.price_kobo):r.excerpt}</p>{slug&&<><div className="prose">{shop?r.description:<Markdown>{r.body?.text||''}</Markdown>}</div>{shop&&<a className="btn" href={contact('Hello SIM One, I am interested in '+r.name)}>Enquire about this piece ↗</a>}</>}</article>)}</div>{related.length>0&&<section aria-labelledby="related-articles"><h2 id="related-articles">Related articles</h2><ul>{related.map(post=><li key={post.slug}><a href={'/blog/'+post.slug}>{post.title}</a></li>)}</ul></section>}</section>
 }else if(page==='contact'){
   const phones = String(settings.phone || '').split(/[,\n]+/).map(number => number.trim()).filter(Boolean);
   const profiles: Record<string, unknown> = settings.social_links || {};
   const socials = [['Instagram', 'instagram'], ['TikTok', 'tiktok'], ['Facebook', 'facebook']]
     .flatMap(([label, key]) => {
       const value = profiles[key];
       if (typeof value !== 'string' || !value.trim()) return [];
       if (value.startsWith('https://') && URL.canParse(value)) {
         const profile = new URL(value);
         const username = profile.pathname.split('/').filter(Boolean)[0];
         const handle = key === 'instagram' && username ? '@' + username : label;
         return [{ label, handle, url: value }];
       }
       return [{ label, handle: value, url: null }];
     });
   body = <section className="inner tall">
     <small>SIM One Fashion</small>
     <h1>Contact the studio.</h1>
     <p>{settings.address || 'Jos, Plateau State, Nigeria'}</p>
     {phones.length > 0 && <ul aria-label="Telephone numbers">{phones.map(number =>
       <li key={number}><a href={'tel:' + number.replace(/[^+\d]/g, '')}>{number}</a></li>
     )}</ul>}
     {settings.email && <p><a href={'mailto:' + settings.email}>{settings.email}</a></p>}
     {settings.whatsapp_phone && <p><a className="btn" href={contact('Hello SIM One Fashion')}>Chat on WhatsApp</a></p>}
     {socials.length > 0 && <ul aria-label="Social profiles">{socials.map(({ label, handle, url }) =>
       <li key={label}>{label} · {url ? <a href={url}>{handle}</a> : handle}</li>
     )}</ul>}
     {!settings.whatsapp_phone && !settings.email && !phones.length && <p>Direct enquiry details are awaiting confirmation.</p>}
   </section>;
 }
 else{const programmes=page==='academy'?(await db.from('academy_programmes').select('*').eq('status','published')).data||[]:[];
 body=<><section className="feature service"><img src={'/studio/'+pathImages[page]+'.webp'} alt="SIM One Fashion studio concept"/><div><small>{page.replaceAll('-',' ')}</small><h1>{heading}</h1><p>{text}</p><a className="btn" href={contact('Hello SIM One, I would like information about '+page.replaceAll('-',' '))}>Enquire with the studio ↗</a></div></section>{details[page]&&<section className="inner"><h2>{page==='academy'?'What you can learn':'How it works'}</h2>{details[page].map(x=><p className="rule" key={x}>{x}</p>)}</section>}{programmes.map(p=><section className="inner" key={p.id}><h2>{p.title}</h2><p>{p.description}</p><p>{money(p.fee_kobo)} · {p.registration_details}</p><a href={contact('I want to register for '+p.title)}>Registration enquiry →</a></section>)}</>}
 return <>{settings.announcement&&<aside>{settings.announcement}</aside>}<header><a className="word" href="/">SIM ONE <b>FASHION</b></a><nav>{links.map(([t,h])=><a key={h} href={h}>{t}</a>)}</nav><a className="headerAction" href={contact('Hello SIM One Fashion')}>{settings.whatsapp_phone?'WhatsApp':'Contact'} ↗</a></header><main>{body}</main><footer><strong>SIM ONE FASHION</strong><p>…Clothing you in your comfort zone.</p><nav>{[['About','/about'],['Contact','/contact'],['48-hour production','/48-hour-production'],['Staff login','/admin']].map(([t,h])=><a key={h} href={h}>{t}</a>)}</nav></footer></>
}
