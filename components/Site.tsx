import BlogIndex from './BlogIndex';
import SocialLinks from './SocialLinks';
import { AcademyPage, BulkPage, ContactPage } from './ServicePages';
import BlogArticle from './BlogArticle';
import AboutPage from './AboutPage';
import ContactForm from './ContactForm';
import MeasurementForm from './MeasurementForm';
import SiteFooter from './SiteFooter';
import StoreTools from './StoreTools';
import { storefrontHeader } from '@/lib/storefront-header';
import { whatsappNumber } from '@/lib/public-settings';
import { notFound } from 'next/navigation';
import { publicDb as db, sections, categories, money, media } from '@/lib/studio';

export const titles:Record<string,string>={shop:'The collection',blog:'Blog',contact:'Contact the studio',...Object.fromEntries(Object.entries(sections).map(([key,[label]])=>[key,label]))};
const pathImages:Record<string,string>={'custom-clothing':'agbada','bulk-production':'workshop',academy:'academy','48-hour-production':'kaftan'};
const details:Record<string,string[]>={'custom-clothing':['Choose your style','Confirm fabric and measurements','Approve your quotation','Fitting, finishing and delivery'],'bulk-production':['Share a design reference','Specify quantities and sizes','Agree on samples, quotation and dates','Production, quality checks and dispatch'],academy:['Men’s native wear and kaftan production','Pattern drafting and fabric cutting','Industrial sewing and finishing','Pricing and fashion business management']};
export default async function Site({parts=[],filter='',search=''}:{parts?:string[],filter?:string,search?:string}){
 const [page='home',slug]=parts;
 if(!titles[page]||parts.length>2||(slug&&!['shop','blog'].includes(page)))notFound();
 const shop = page === 'shop';
 const listing = shop || page === 'blog';
 const publishedAt = new Date().toISOString();
 const sectionQuery = db.from('site_sections').select('section_key,published_content');
 let entries = listing
   ? db.from(shop ? 'products' : 'blog_posts').select('*').eq('status', 'published')
   : null;
 if (entries && !shop) entries = entries.lte('publish_at', publishedAt);
 if (entries && slug) entries = entries.eq('slug', slug);

 const [config, copy, catalogue, result, academy, recent] = await Promise.all([
   db.from('business_settings').select('address,phone,email,whatsapp_phone,announcement,social_links')
     .eq('id', 1).abortSignal(AbortSignal.timeout(10000)).maybeSingle(),
   (page === 'home' ? sectionQuery : sectionQuery.eq('section_key', page)).abortSignal(AbortSignal.timeout(10000)),
   listing && (!slug || !shop)
     ? db.from(shop ? 'product_categories' : 'blog_categories').select('id,name')
       .order('name').abortSignal(AbortSignal.timeout(10000))
     : null,
   entries?.order(shop ? 'created_at' : 'publish_at', { ascending: false }).abortSignal(AbortSignal.timeout(10000)),
   page === 'academy'
     ? db.from('academy_programmes').select('*').eq('status', 'published').abortSignal(AbortSignal.timeout(10000))
     : null,
   page === 'blog' && slug
     ? db.from('blog_posts').select('slug,title,excerpt,cover_image_path,publish_at')
       .eq('status', 'published').lte('publish_at', publishedAt).neq('slug', slug)
       .order('publish_at', { ascending: false }).limit(3).abortSignal(AbortSignal.timeout(10000))
     : null,
 ]);
 const settings: Partial<NonNullable<typeof config.data>> = config.data ?? { whatsapp_phone: '2348034150577' };
 const content=Object.fromEntries((copy.data||[]).map(r=>[r.section_key,r.published_content]));
 const [title,description]=sections[page as keyof typeof sections]||[titles[page],''];
 const heading=content[page]?.title||title, text=content[page]?.description||description;
 const email = typeof settings.email === 'string' && /^[^\s@?,]+@[^\s@?,]+\.[^\s@?,]+$/.test(settings.email.trim()) ? settings.email.trim() : '';
 const whatsapp = whatsappNumber(settings.whatsapp_phone);
 const contact=(message:string)=>settings.whatsapp_phone?'https://wa.me/'+settings.whatsapp_phone+'?text='+encodeURIComponent(message):'/contact';
 let body;
 if(page==='home')body=<><section className="hero"><div className="heroText"><small>Menswear studio · Jos, Nigeria</small><h1>{heading}</h1><p>{text}</p><div className="actions"><a className="btn" href="/shop">Explore the collection ↗</a><a href="/custom-clothing">Custom clothing →</a></div></div><img src="/studio/agbada.webp" alt="Ivory embroidered agbada on a tailor’s form"/></section><div className="ways">{[['Shop menswear','/shop'],['Produce with us','/bulk-production'],['Learn tailoring','/academy']].map(([t,h])=><a href={h} key={h}>{t} ↗</a>)}</div><section className="inner"><small>Selected styles</small><h2>The collection</h2><div className="grid">{['kaftan','senator','black-agbada'].map((im,i)=><a key={im} href={'/shop?category='+encodeURIComponent(categories[i])}><img src={'/studio/'+im+'.webp'} alt={categories[i]}/><h3>{categories[i]} ↗</h3></a>)}</div></section>{['bulk-production','academy'].map((key,i)=><section key={key} className={'feature f'+i}><img src={'/studio/'+pathImages[key]+'.webp'} alt={i?'Training at a sewing machine':'Fabric cutting in the workshop'}/><div><small>{i?'SIM One Fashion Academy':'Garment production'}</small><h2>{content[key]?.title||sections[key as keyof typeof sections][0]}</h2><p>{content[key]?.description||sections[key as keyof typeof sections][1]}</p><a href={'/'+key}>{i?'Explore the academy':'Discuss a production run'} →</a></div></section>)}<section className="inner call"><h2>Need a piece sooner?</h2><a href="/48-hour-production">Check 48-hour production eligibility ↗</a></section><section className="inner"><h2>Blog</h2><a href="/blog">Read news and updates →</a></section></>;
 else if (listing) {
 const cats = catalogue?.data ?? [];
 if (result?.error && !shop) throw new Error('Articles temporarily unavailable');
 const term = search.trim().toLowerCase();
 const rows = (result?.data ?? []).filter(row => slug || (
   (!filter || cats.some(category => category.name === filter && category.id === row.category_id))
   && (!term || (shop ? row.name : [row.title, row.excerpt].join(' ')).toLowerCase().includes(term))
 ));
 if(slug&&!rows.length)notFound();
 if (!shop && !slug) {
   const usedCategories = new Set((result?.data ?? []).map(post => post.category_id));
   body = <BlogIndex heading={heading} posts={rows}
     categories={cats.filter(category => usedCategories.has(category.id) || category.name === filter)}
     filter={filter} search={search} />;
 } else if (!shop) {
   const post = rows[0];
   body = <BlogArticle post={post} recent={recent?.data ?? []}
     category={cats.find(category => category.id === post.category_id)?.name} />;
 } else {
 body=<section className={shop ? `inner tall shop-page${slug ? ' shop-detail' : ''}` : 'inner tall blog-page'}><small>{shop?'Menswear':'News and updates'}</small><h1>{slug?(rows[0].name||rows[0].title):heading}</h1>{!slug&&<form className="filters"><input name="q" aria-label="Search" placeholder={shop?'Search the collection':'Search articles'} defaultValue={search}/><select aria-label="Category" name="category" defaultValue={filter}><option value="">All categories</option>{cats.map(c=><option key={c.id} value={c.name}>{c.name}</option>)}</select><button>Filter</button></form>}{!rows.length&&<p>{search||filter?'No published entries match your selection.':shop?'Contact the studio for current availability.':'Studio updates will appear here.'}</p>}<div className={slug?'detail':'grid'}>{rows.map(r=><article key={r.id}>
  {shop && slug ? <div className="shop-detail-gallery">{(slug?(r.image_paths||[r.cover_image_path]):[r.image_paths?.[0]||r.cover_image_path]).filter(Boolean).map((im:string)=><img src={media(im)} alt={r.name||r.title} loading={slug ? undefined : "lazy"} key={im}/>)}</div> : (slug?(r.image_paths||[r.cover_image_path]):[r.image_paths?.[0]||r.cover_image_path]).filter(Boolean).map((im:string)=><img src={media(im)} alt={r.name||r.title} loading={slug ? undefined : "lazy"} key={im}/>)}
  <div className={shop && slug ? 'shop-detail-copy' : undefined}>{!slug&&<h3><a href={'/'+page+'/'+r.slug}>{r.name||r.title} ↗</a></h3>}{shop && Number.isSafeInteger(r.price_kobo) && r.price_kobo > 0
  ? <div className="store-buy" data-store-buy="" data-slug={r.slug} data-name={r.name} data-price={r.price_kobo}>
      <span data-store-price={r.price_kobo}>{money(r.price_kobo)}</span>
      <button type="button">Add to cart</button>
    </div>
  : <p>{shop ? 'Price on enquiry' : r.excerpt}</p>}{slug&&<><div className="prose">{r.description}</div>{shop&&<a className="btn" href={contact('Hello SIM One, I am interested in '+r.name)}>Enquire about this piece ↗</a>}</>}</div></article>)}</div></section>
 }
 } else if (page === 'contact') {
   const phones = String(settings.phone || '').split(/[,\n]+/).map(number => number.trim()).filter(Boolean);
   body = <ContactPage socials={<SocialLinks values={settings.social_links} />} chat={whatsapp ? contact('Hello SIM One Fashion') : undefined}
     form={(email || whatsapp) && <div className="contact-enquiry">
       <h2>Contact form</h2>
       <ContactForm email={email} whatsapp={whatsapp} />
     </div>}
     details={<>
       <div aria-label="Studio address">
         <span className="sim-contact-icon" aria-hidden="true"><span className="sim-footer-icon sim-footer-pin" /></span>
         <address>{settings.address || 'Jos, Plateau State, Nigeria'}</address>
       </div>
       {email && <div aria-label="Email">
         <span className="sim-contact-icon" aria-hidden="true"><span className="sim-footer-icon sim-footer-mail" /></span>
         <a href={'mailto:' + email}>{email}</a>
       </div>}
       {phones.length > 0 && <div aria-label="Telephone">
         <span className="sim-contact-icon" aria-hidden="true"><span className="sim-footer-icon sim-footer-phone" /></span>
         <div>{phones.map(number => <a key={number} href={'tel:' + number.replace(/[^+\d]/g, '')}>{number}</a>)}</div>
       </div>}
     </>} />;
 } else if (page === 'about') body = <AboutPage heading={heading} description={text} />;
 else if (page === 'bulk-production') body = <BulkPage heading={content[page]?.title} description={content[page]?.description} quote={contact(
   'Hello SIM One Fashion, I’d like a bulk production quote.\n\nDesigns and quantities (at least 10 pieces total):\nSizes:\nFabric (I have fabric / please source it):\nDelivery city and country:\nTarget date:'
 )} />;
 else if (page === 'academy') body = <AcademyPage heading={content[page]?.title} description={content[page]?.description} programmes={academy?.data ?? []} contact={contact} />;
 else {
   const isCustom = page === 'custom-clothing';
   body = <>
     <section className="feature service">
       <img src={isCustom ? '/studio/client/embroidery.webp' : '/studio/' + pathImages[page] + '.webp'} alt={isCustom ? 'Four SIM One garments showing different pocket and placket embroidery' : 'SIM One Fashion studio concept'} />
       <div className="service-intro-copy">
         <small>{page.replaceAll('-', ' ')}</small>
         <h1>{heading}</h1>
         <p>{text}</p>
         <a className="btn" href={isCustom ? '#measurements' : contact('Hello SIM One, I would like information about ' + page.replaceAll('-', ' '))}>
           {isCustom ? 'Choose your garments' : 'Enquire with the studio ↗'}
         </a>
       </div>
     </section>
     {isCustom && <section className="inner measurement-section">
       <h2 id="measurements">Start your custom order</h2>
       {whatsapp || email ? <MeasurementForm whatsapp={whatsapp} email={email} /> : <a href="/contact">Contact the studio to share your measurements</a>}
     </section>}
     {details[page] && <section className="inner">
       <h2>How it works</h2>
       {details[page].map(step => <p className="rule" key={step}>{step}</p>)}
     </section>}
   </>;
 }
 return <>
   <header className="ts-header sim-store-header" dangerouslySetInnerHTML={{
     __html: storefrontHeader('/' + page, settings.announcement, Boolean(slug), whatsapp),
   }} />
   <main className="studio-main">{body}</main>
   <SiteFooter address={settings.address} phone={settings.phone} email={email} whatsapp={whatsapp} socials={settings.social_links} />
   <StoreTools />
 </>;
}
