import BlogIndex from './BlogIndex';
import SocialLinks from './SocialLinks';
import { AcademyPage, BulkPage, ContactPage } from './ServicePages';
import BlogArticle from './BlogArticle';
import AboutPage from './AboutPage';
import ContactForm from './ContactForm';
import MeasurementForm from './MeasurementForm';
import SiteFooter from './SiteFooter';
import StoreTools from './StoreTools';
import ProductPurchase from './ProductPurchase';
import { storefrontHeader } from '@/lib/storefront-header';
import { whatsappNumber } from '@/lib/public-settings';
import { collections, isCollectionSlug, type CollectionSlug } from '@/lib/collection-seo';
import { breadcrumbs, jsonLd, publicUrl, studioEntity } from '@/lib/search-markup';
import { fabricOptions } from '@/lib/fabric-options';
import { articlePresentation } from '@/lib/blog';
import { notFound } from 'next/navigation';
import { publicDb as db, sections, categories, media } from '@/lib/studio';

export const titles:Record<string,string>={shop:'The collection',blog:'Blog',contact:'Contact the studio',...Object.fromEntries(Object.entries(sections).map(([key,[label]])=>[key,label]))};
const pathImages:Record<string,string>={'custom-clothing':'agbada','bulk-production':'workshop',academy:'academy','48-hour-production':'kaftan'};
const details:Record<string,string[]>={'custom-clothing':['Choose your style','Confirm fabric and measurements','Approve your quotation','Fitting, finishing and delivery'],'bulk-production':['Share a design reference','Specify quantities and sizes','Agree on samples, quotation and dates','Production, quality checks and dispatch'],academy:['Men’s native wear and kaftan production','Pattern drafting and fabric cutting','Industrial sewing and finishing','Pricing and fashion business management']};
export default async function Site({parts=[],filter='',search='',collection,fabric}:{parts?:string[],filter?:string,search?:string,collection?:CollectionSlug,fabric?:string}){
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
     .eq('id', 1).abortSignal(AbortSignal.timeout(5000)).maybeSingle(),
   (page === 'home' ? sectionQuery : sectionQuery.eq('section_key', page)).abortSignal(AbortSignal.timeout(5000)),
   listing
     ? db.from(shop ? 'product_categories' : 'blog_categories').select('id,name,slug')
       .order('name').abortSignal(AbortSignal.timeout(5000))
     : null,
   entries?.order(shop ? 'created_at' : 'publish_at', { ascending: false }).abortSignal(AbortSignal.timeout(5000)),
   page === 'academy'
     ? db.from('academy_programmes').select('*').eq('status', 'published').abortSignal(AbortSignal.timeout(5000))
     : null,
   page === 'blog' && slug
     ? db.from('blog_posts').select('slug,title,excerpt,cover_image_path,publish_at')
       .eq('status', 'published').lte('publish_at', publishedAt).neq('slug', slug)
       .order('publish_at', { ascending: false }).limit(3).abortSignal(AbortSignal.timeout(5000))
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
   (!filter || cats.some(category => (category.name === filter || (shop && category.slug === filter)) && category.id === row.category_id))
   && (!term || (shop ? row.name : [row.title, row.excerpt].join(' ')).toLowerCase().includes(term))
 ));
 if((slug || collection) && !rows.length)notFound();
 if (!shop && !slug) {
   const usedCategories = new Set((result?.data ?? []).map(post => post.category_id));
   body = <BlogIndex heading={heading} posts={rows}
     categories={cats.filter(category => usedCategories.has(category.id) || category.name === filter)}
     filter={filter} search={search} />;
 } else if (!shop) {
   const post = rows[0];
   const cover = articlePresentation(post).cover;
   body = <>
     <script type="application/ld+json" dangerouslySetInnerHTML={{__html: jsonLd([
       breadcrumbs([['Home','/'], ['Blog','/blog'], [post.title, '/blog/' + post.slug]]),
       { '@type': 'BlogPosting', headline: post.title, url: publicUrl('/blog/' + post.slug),
         description: post.excerpt || undefined, datePublished: post.publish_at, image: cover ? publicUrl(media(cover)) : undefined,
         author: { '@type': 'Organization', ...studioEntity }, publisher: studioEntity },
     ])}} />
     <BlogArticle post={post} recent={recent?.data ?? []}
       category={cats.find(category => category.id === post.category_id)?.name} />
   </>;
 } else {
   const selected = cats.find(category => category.name === filter || category.slug === filter);
   const collectionPage = collection ? collections[collection] : undefined;
   const visibleProducts = new Set(rows.map(product => product.id));
   const products = slug || collection ? rows : (result?.data ?? []);
   const hasFilter = Boolean(search || filter);
   body = <section className={slug ? 'inner tall shop-page shop-detail' : 'inner tall shop-page'} data-live-collection={!slug && !collection ? '' : undefined}>
     {!slug && <><small>Menswear</small><h1>{collectionPage?.title ?? heading}</h1></>}
     {collectionPage && collection && <>
       <p className="shop-description">{collectionPage.intro}</p>
       <p className="collection-page-links"><a href="/shop">Browse all menswear</a> · <a href="/custom-clothing">Ask about made-to-measure</a></p>
       <script type="application/ld+json" dangerouslySetInnerHTML={{__html: jsonLd([
         breadcrumbs([['Home','/'], ['Collection','/shop'], [collectionPage.name, '/collections/' + collection]]),
         {'@type': 'CollectionPage', name: collectionPage.title, description: collectionPage.description, url: publicUrl('/collections/' + collection)},
       ])}} />
     </>}
     {!slug && !collection && <form className="filters" data-collection-filters method="get" action="/shop">
       <input name="q" aria-label="Search" placeholder="Search the collection" defaultValue={search} />
       <select aria-label="Category" name="category" defaultValue={selected?.name ?? filter}>
         <option value="">All categories</option>
         {filter && !selected && <option value={filter}>{filter}</option>}
         {cats.map(category => <option key={category.id} value={category.name} data-category-id={category.id} data-category-slug={category.slug}>{category.name}</option>)}
       </select>
       <button>Filter</button>
     </form>}
     {!slug && !collection && <p data-collection-empty hidden={rows.length > 0 || !hasFilter}>No published entries match your selection.</p>}
     {!slug && !collection && !products.length && <p data-collection-unavailable hidden={hasFilter}>Contact the studio for current availability.</p>}
     {!slug && !collection && <span data-collection-status className="sr-only" role="status" />}
     {!slug && !collection && <nav className="shop-collection-links" aria-label="Browse collections">
       {cats.filter(category => isCollectionSlug(category.slug) && products.some(product => product.category_id === category.id)).map(category =>
         <a key={category.id} href={'/collections/' + category.slug}>{category.name}</a>
       )}
     </nav>}
     <div className={slug ? 'detail' : 'grid'}>{products.map(product => <article key={product.id} className={slug ? undefined : 'shop-card'}
       hidden={!slug && !visibleProducts.has(product.id)}
       data-collection-product={!slug ? '' : undefined}
       data-category-id={product.category_id ?? ''}
       data-product-name={product.name}>
       {slug ? <>
         <ProductSearchData product={product} category={cats.find(category => category.id === product.category_id)?.slug} />
         <div className="shop-detail-gallery">{product.image_paths?.filter(Boolean).map((image: string) =>
           <img src={media(image)} alt={product.name} key={image} />)}</div>
         <div className="shop-detail-copy">
           <h1>{product.name}</h1>
           {product.description?.trim() && <p className="shop-description">{product.description.trim()}</p>}
           <ProductPurchase product={product} detail fabric={fabric} />
           <a className="shop-enquiry" href={contact('Hello SIM One, I am interested in ' + product.name)}>Enquire about this piece</a>
         </div>
       </> : <>
         <a className="shop-card-product" href={'/shop/' + product.slug}>
           {product.image_paths?.[0] && <img src={media(product.image_paths[0])} alt="" loading="lazy" />}
           <h3>{product.name}</h3>
         </a>
         <ProductPurchase product={product} detail={false} />
       </>}
     </article>)}</div>
   </section>;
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
         <h1>{isCustom && !content[page]?.title ? 'Men’s tailor in Jos, Nigeria' : heading}</h1>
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
     {isCustom && <section className="inner custom-order-guide" aria-labelledby="custom-order-guide-title">
       <h2 id="custom-order-guide-title">Order custom menswear from Jos</h2>
       <p>We deliver across Nigeria and worldwide.</p>
       <p>Visit SIM One Fashion in Jos for a fitting, or send us your measurements from wherever you are. We make kaftans, agbada, senator outfits and suits to measure.</p>
       <h3>How do I order from outside Jos?</h3>
       <p>Choose a style from the collection or share a reference photo. Send the measurements requested for your garment and tell us where you want it delivered. We’ll confirm the fabric, fit, quote and delivery arrangements before production.</p>
       <h3>What will my outfit cost?</h3>
       <p>Fabric prices appear on the relevant product pages. Ask the studio for a quote if you want changes to the design or extra finishing.</p>
       <p className="collection-page-links"><a href="/collections/kaftans">Men’s kaftans</a> · <a href="/collections/agbada-babanriga">Agbada</a> · <a href="/collections/senator-wear">Senator wear</a> · <a href="/collections/suits">Men’s suits</a></p>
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

function ProductSearchData({ product, category }: {
  product: { slug: string; name: string; description?: string | null; image_paths?: string[] | null; price_kobo?: number | null; fabric_options?: unknown };
  category?: string;
}) {
  const path = '/shop/' + encodeURIComponent(product.slug);
  const trail: Array<[string, string]> = [['Home', '/'], ['Collection', '/shop']];
  const collectionHref = isCollectionSlug(category) ? '/collections/' + category : undefined;
  if (collectionHref && isCollectionSlug(category)) trail.push([collections[category].name, collectionHref]);
  trail.push([product.name, path]);

  const options = fabricOptions(product.fabric_options);
  const price = product.price_kobo ?? 0;
  const images = product.image_paths?.filter(Boolean).map(image => publicUrl(media(image))) ?? [];
  const common = {
    name: product.name, url: publicUrl(path),
    description: product.description?.trim() || undefined,
    image: images.length ? images : undefined,
    brand: { '@type': 'Brand', name: studioEntity.name },
  };
  const offer = (url: string, kobo: number) => ({ '@type': 'Offer', url, price: kobo / 100, priceCurrency: 'NGN' });
  const markup = options.length ? {
    '@type': 'ProductGroup', ...common, productGroupID: product.slug,
    variesBy: ['https://schema.org/material'],
    hasVariant: options.map(option => {
      const url = publicUrl(path + '?fabric=' + encodeURIComponent(option.id));
      return {
        '@type': 'Product', ...common, name: product.name + ' – ' + option.name, url,
        sku: product.slug + '-' + option.id, material: option.name, inProductGroupWithID: product.slug,
        offers: offer(url, option.price),
      };
    }),
  } : {
    '@type': 'Product', ...common,
    offers: Number.isSafeInteger(price) && price > 0 ? offer(common.url, price) : undefined,
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: jsonLd([breadcrumbs(trail), markup])}} />;
}
