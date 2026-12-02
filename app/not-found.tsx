import SiteFooter from '@/components/SiteFooter';
import StoreTools from '@/components/StoreTools';
import { storefrontHeader } from '@/lib/storefront-header';

export default function NotFound() {
  return (
    <>
      <header className="ts-header sim-store-header" dangerouslySetInnerHTML={{
        __html: storefrontHeader(''),
      }} />
      <main className="studio-main">
        <section className="inner missing-page" aria-labelledby="missing-page-title">
          <small>Error 404</small>
          <h1 id="missing-page-title">Page not found.</h1>
          <p>This link may be out of date, or the page may have moved.</p>
          <div className="actions">
            <a className="btn" href="/shop">Browse the collection</a>
            <a href="/storefront">Back to homepage</a>
          </div>
        </section>
      </main>
      <SiteFooter email="hello@simonefashion.com" whatsapp="2348034150577" />
      <StoreTools />
    </>
  );
}
