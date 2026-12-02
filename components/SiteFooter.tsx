import BrandLogo from './BrandLogo';
import SocialLinks from './SocialLinks';

const footerGroups = [
  { label: 'Shop', links: [['Collection', '/shop'], ['Custom clothing', '/custom-clothing'], ['Bulk production', '/bulk-production']] },
  { label: 'Studio', links: [['About Us', '/about'], ['Academy', '/academy'], ['Blog', '/blog'], ['48-hour production', '/48-hour-production']] },
];

export default function SiteFooter({ address, phone, email, whatsapp, socials }: {
  address?: string;
  phone?: string;
  email: string;
  whatsapp: string;
  socials?: unknown;
}) {
  const phones = String(phone || '').split(/[,\n]+/).map(number => number.trim()).filter(Boolean);
  return (
    <footer id="site-footer" className="sim-footer">
      <div className="sim-footer-inner">
        <div className="sim-footer-brand">
          <div className="sim-footer-identity">
            <BrandLogo />
            <span>SIM One Fashion</span>
          </div>
          <p className="sim-footer-tagline">Clothing you in your comfort zone.</p>
          <a className="sim-footer-cta" href="/contact">
            <span>Orders &amp; enquiries</span>
            <strong>Get in touch</strong>
          </a>
        </div>
        <nav className="sim-footer-nav" aria-label="Footer">
          {footerGroups.map(({ label, links }) => (
            <div key={label}>
              <h2>{label}</h2>
              <ul>{links.map(([title, href]) => <li key={href}><a href={href}>{title}</a></li>)}</ul>
            </div>
          ))}
        </nav>
        <div className="sim-footer-contact">
          <h2><a href="/contact">Contact</a></h2>
          <address>
            {address && <div className="sim-footer-row">
              <span className="sim-footer-icon sim-footer-pin" aria-hidden="true" /><span>{address}</span>
            </div>}
            {phones.length > 0 && <div className="sim-footer-row">
              <span className="sim-footer-icon sim-footer-phone" aria-hidden="true" />
              <div className="sim-footer-phones">{phones.map(number =>
                <a href={'tel:' + number.replace(/[^+\d]/g, '')} key={number}>{number}</a>
              )}</div>
            </div>}
            {email && <div className="sim-footer-row">
              <span className="sim-footer-icon sim-footer-mail" aria-hidden="true" /><a href={'mailto:' + email}>{email}</a>
            </div>}
            {whatsapp && <div className="sim-footer-row">
              <span className="sim-footer-icon sim-footer-chat" aria-hidden="true" /><a href={'https://wa.me/' + whatsapp}>WhatsApp</a>
            </div>}
          </address>
        </div>
      </div>
      <div className="sim-footer-bottom">
        <SocialLinks values={socials} />
        <small>© SIM One Fashion. All rights reserved.</small>
      </div>
    </footer>
  );
}
