import { sections } from '@/lib/studio';

type Copy = Record<string, { title?: string; description?: string } | null>;
type Enquiry = (message: string) => string;

const styles = [
  { name: 'Kaftans', image: 'kaftan', detail: 'Chocolate fabric with embroidery along the neckline and cuffs.' },
  { name: 'Senator Wear', image: 'senator', detail: 'An ivory set with a concealed placket and a simple chest pocket.' },
  { name: 'Agbada / Babanriga', image: 'black-agbada', detail: 'Black agbada with geometric embroidery across the chest.' },
];

export function StyleGuide({ contact }: { contact?: Enquiry }) {
  return <div className="styleGrid">{styles.map(style => (
    <figure key={style.name}>
      <a href={contact ? contact(`Hello SIM One Fashion, I’d like to ask about ${style.name}.`) : '/shop?category=' + encodeURIComponent(style.name)}>
        <img src={`/studio/${style.image}.webp`} alt={style.detail} loading="lazy" />
        <figcaption>{style.name}{contact && <span>Ask about this style</span>}</figcaption>
      </a>
    </figure>
  ))}</div>;
}

export function StudioHome({ copy }: { copy: Copy }) {
  return <>
    <section className="cover">
      <div className="coverCopy">
        <h1>{copy.home?.title || 'Menswear, made in Jos.'}</h1>
        <p>{copy.home?.description || 'Kaftans, senator wear and agbada. Ready to wear or cut to your measurements.'}</p>
        <a className="studioLink" href="/shop">Browse menswear</a>
      </div>
      <img src="/studio/agbada.webp" alt="Ivory agbada with tonal embroidery on a dress form" fetchPriority="high" />
    </section>

    <section className="inner styleSection" aria-labelledby="styles">
      <div className="sectionTitle">
        <h2 id="styles">Explore the styles</h2>
        <p>Illustrated style references</p>
      </div>
      <StyleGuide />
    </section>

    <section className="cutSection">
      <img src="/studio/workshop.webp" alt="Illustration of a tailor chalking out a pattern on navy fabric" loading="lazy" />
      <div className="cutCopy">
        <h2>{copy['bulk-production']?.title || 'Garment production for fashion labels'}</h2>
        <p>{copy['bulk-production']?.description || sections['bulk-production'][1]}</p>
        <a className="studioLink" href="/bulk-production">Bulk production enquiries</a>
      </div>
    </section>

    <section className="inner studioIndex">
      <article>
        <h2>{copy['custom-clothing']?.title || 'Custom clothing'}</h2>
        <p>{copy['custom-clothing']?.description || 'Bring a reference or start with a style you like. We’ll discuss the fabric, fit and measurements before cutting.'}</p>
        <a className="studioLink" href="/custom-clothing">How custom orders work</a>
      </article>
      <article>
        <h2>{copy.academy?.title || 'Fashion academy'}</h2>
        <p>{copy.academy?.description || 'Practise pattern drafting, fabric cutting, industrial sewing and finishing in Jos.'}</p>
        <a className="studioLink" href="/academy">See what you’ll learn</a>
      </article>
    </section>
    <div className="inner turnaround">
      <p><strong>48-hour production</strong> for selected kaftans and native wear.</p>
      <a className="studioLink" href="/48-hour-production">Check eligibility</a>
    </div>
  </>;
}
