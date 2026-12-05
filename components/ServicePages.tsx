import type { ReactNode } from 'react';
import { money } from '@/lib/studio';

const imageRoot = '/studio/services/';

export function BulkPage({ quote, heading, description }: { quote: string; heading?: string; description?: string }) {
  return <div className="sim-service-page">
    <section className="sim-draft-hero sim-bulk-hero">
      <div className="sim-service-width">
        <small>Bulk production</small>
        <h1>{heading ? heading.split(/(\bproduction\b)/i).map((part, index) => index % 2 ? <em key={index}>{part}</em> : part) : <>Small-batch garment<br /><em>production</em> in Nigeria.</>}</h1>
        <p>{description || 'We produce kaftans, senator sets and other native menswear for clothing brands.'}</p>
        <p><strong>Minimum order: 10 pieces</strong></p>
        <a className="btn" href={quote}>Request a quote</a>
      </div>
    </section>
    <ul className="sim-service-strip" aria-label="Bulk production styles">
      <li>Kaftans</li><li>Senator sets</li><li>Other native menswear</li>
    </ul>
    <section className="sim-service-width sim-service-section">
      <h2>How it works</h2>
      <div className="sim-service-split">
        <img className="sim-service-photo" src="/studio/client/production-batch.webp" alt="Stacks of finished SIM One garments packed in the studio" loading="lazy" />
        <div>
          <p>Share your designs, quantities, sizes, fabric requirements, destination and target date for a quotation.</p>
          <ol className="sim-production-steps">
            <li>Share a design reference</li>
            <li>Specify quantities and sizes</li>
            <li>Agree on samples, quotation and dates</li>
            <li>Production, quality checks and dispatch</li>
          </ol>
          <p>You can mix styles and sizes within your order. Bring your own fabric or ask us to source it.</p>
          <a className="btn" href={quote}>Request a quote</a>
        </div>
      </div>
      <img className="sim-bulk-fabric" src={imageRoot + 'bulk-fabric.webp'} alt="Illustrative fabric preparation" loading="lazy" />
    </section>
  </div>;
}

type Programme = { id: string | number; slug: string; title: string; description?: string; registration_details?: string; fee_kobo?: number | null };

export function AcademyPage({ programmes, contact, heading, description }: { programmes: Programme[]; contact: (message: string) => string; heading?: string; description?: string }) {
  return <div className="sim-service-page">
    <section className="sim-draft-hero sim-academy-hero">
      <div className="sim-service-width sim-service-split">
        <div>
          <small>SIM One Fashion Academy</small>
          <h1>{heading || 'Fashion apprenticeship in Jos'}</h1>
          <p>{description || 'Training for aspiring designers and practising tailors. Learn pattern drafting, fabric cutting, industrial sewing and the business of fashion.'}</p>
          <a className="btn" href="#programme">View programme</a>
        </div>
        <img className="sim-academy-mentor" src="/studio/services/academy-mentor.webp" alt="Fashion designer wearing a measuring tape in a tailoring studio" fetchPriority="high" />
      </div>
    </section>
    <ul className="sim-service-strip" aria-label="Training benefits">
      <li>Practical skills</li><li>Workshop training</li><li>Fashion business</li>
    </ul>
    <section id="programme" className="sim-service-width sim-service-section">
      <h2>Apprenticeship and training</h2>
      {programmes.length ? programmes.map(programme => <article className="sim-programme-card sim-service-split" key={programme.id}>
        <div>
          <h3>{programme.title}</h3>
          <p>{programme.description}</p>
          <a className="btn" href={contact("Hello, SIM One Fashion. I'd like to enroll for your apprenticeship programme.")}>Ask how to apply</a>
        </div>
        <ul className="sim-programme-facts">
          {String(programme.registration_details ?? '').split('\n').map(line => line.trim()).filter(Boolean)
            .map((line, index) => <li key={index}>{line}</li>)}
          <li>{programme.fee_kobo == null ? 'Fee on enquiry' : <>
            <strong>{programme.slug === 'practical-garment-production' ? 'Registration fee' : 'Programme fee'}</strong>{' '}
            <span data-store-price={programme.fee_kobo}>{money(programme.fee_kobo)}</span>
          </>}</li>
        </ul>
      </article>) : <a className="btn" href={contact('Hello SIM One Fashion, I’d like to ask about academy training.')}>Ask about the next intake</a>}
    </section>
    <section className="sim-service-width sim-service-section sim-service-split">
      <div className="sim-academy-panes">
        <img src="/studio/academy-stock-drafting.webp?v=8483977" alt="Fashion designer drafting a pattern on blue fabric" loading="lazy" />
        <img src="/studio/academy-stock-sewing.webp?v=9849636" alt="Fashion designer working with fabric at a studio table" loading="lazy" />
      </div>
      <div>
        <h2>What you can learn</h2>
        <ul className="sim-production-steps">
          <li>Men’s native wear, kaftans, senator wear and agbada</li>
          <li>Shirts, trousers, pattern drafting and fabric cutting</li>
          <li>Industrial machine operation and garment finishing</li>
          <li>Pricing, customer service and marketing</li>
        </ul>
      </div>
    </section>
  </div>;
}

const faqs = [
  ['What services do you offer?', 'We specialise in men’s clothing, custom tailoring and garment production for individuals and fashion brands.'],
  ['How can I place an order?', 'Choose a piece or send us a design reference on WhatsApp. Include your size or measurements and delivery destination so we can confirm pricing and next steps.'],
  ['Do you make custom clothing?', 'Yes. Contact our team to discuss your design, fabric and fitting requirements.'],
  ['Can fashion brands work with you?', 'Yes. We offer garment production services for fashion brands. Get in touch to discuss your project.'],
  ['How can I get a quotation?', 'Share your requirements by email or WhatsApp so we can discuss pricing with you.'],
];

export function ContactPage({ form, details, socials, chat }: { form: ReactNode; details: ReactNode; socials: ReactNode; chat?: string }) {
  return <div className="sim-service-page sim-contact-page">
    <section className="sim-draft-hero sim-contact-hero">
      <div className="sim-service-width">
        <h1>Contact our menswear studio<br /> in Jos</h1>
        {form}
        <div className="sim-contact-methods">{details}</div>
        {socials}
      </div>
    </section>
    <section className="sim-service-width sim-service-section sim-service-split sim-contact-faq">
      <div>
        <h2>Frequently<br /> asked questions</h2>
        <p>Find quick answers to common questions below. Need more help? Contact us anytime for further assistance!</p>
        {chat && <a className="btn" href={chat}>Chat with our team</a>}
      </div>
      <div>
        {faqs.map(([question, answer], index) => <details key={question} open={index === 0}>
          <summary>{question}</summary><p>{answer}</p>
        </details>)}
      </div>
    </section>
    {chat && <section className="sim-contact-close">
      <h2>Let’s create something that fits you.</h2>
      <a className="btn" href={chat}>Get in touch on WhatsApp</a>
    </section>}
  </div>;
}
