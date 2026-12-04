const services = [
  {
    title: 'Menswear',
    description: 'Shop ready-to-wear kaftans, agbada, senator wear, jalabia and suits, or have a garment made to your measurements.',
    links: [['Shop the collection', '/shop'], ['Explore custom clothing', '/custom-clothing']],
  },
  {
    title: 'Garment production',
    description: 'We sew in bulk for fashion labels. We agree on the design, sizes, fabric and quantities with each client before starting a production run.',
    links: [['Explore bulk production', '/bulk-production']],
  },
  {
    title: 'Tailoring training',
    description: 'Through the SIM One Fashion Academy, aspiring designers and working tailors can learn pattern drafting, fabric cutting, sewing and finishing. The studio also offers structured internships.',
    links: [['Visit the academy', '/academy']],
  },
];

export default function AboutPage({ heading, description }: { heading: string; description: string }) {
  return (
    <div className="about-page">
      <div className="about-opening">
        <section className="about-hero" aria-labelledby="about-title">
          <div>
            <small>Jos, Nigeria · Worldwide delivery</small>
            <h1 id="about-title">{heading}</h1>
            <p>{description}</p>
            <a className="btn" href="/shop">Explore the collection</a>
          </div>
          <img src="/studio/client/studio-sign.webp" alt="Cream and dark garments beneath the SIM One Fashion studio sign" fetchPriority="high" />
        </section>

        <dl className="about-figures" aria-label="SIM One Fashion in numbers">
          <div>
            <dt>Making quality menswear</dt>
            <dd>6 <span>years</span></dd>
          </div>
          <div>
            <dt>Clients served</dt>
            <dd>1,000+</dd>
          </div>
          <div>
            <dt><a href="https://www.google.com/maps/place/SIM+One+Fashion+Jos/@9.9248656,8.8878253,17z/data=!4m8!3m7!1s0x1053734a6b55a491:0x41570b30361bb77a!8m2!3d9.9248603!4d8.8904002!9m1!1b1!16s%2Fg%2F11mc2rgwq5?entry=ttu">On Google from 69 reviews</a></dt>
            <dd>4.8<span>/5</span></dd>
          </div>
        </dl>
      </div>

      <section className="about-services" aria-labelledby="what-we-do">
        <h2 id="what-we-do">What we do</h2>
        <div className="about-services-grid">
          {services.map(({ title, description, links }) => (
            <div className="about-service" key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
              <div className="about-service-links">
                {links.map(([label, href]) => <a className="btn" key={href} href={href}>{label}</a>)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="inner about-story about-story-intro" aria-labelledby="our-story">
        <h2 id="our-story">Our story</h2>
        <div>
          <p>Shafiu Mashood founded SIM One Fashion in Jos, Plateau State, Nigeria. The studio makes Nigerian menswear for everyday wear, work and special occasions, with an emphasis on fit, comfort and careful finishing.</p>
          <p>Today, we make clothes for individuals, handle production for fashion labels and teach tailoring through our academy. Orders are packed in Jos and shipped across Nigeria and internationally.</p>
        </div>
      </section>

      <section className="inner about-story" aria-labelledby="how-we-make-clothes">
        <h2 id="how-we-make-clothes">How we make your clothes</h2>
        <p>For a custom order, we agree on the design, fabric and measurements with you. Once the quote and payment are confirmed, we cut and sew the garment. Before packing it for delivery, we check the measurements, stitching and finishing.</p>
      </section>

      <div className="inner about-purpose">
        <section aria-labelledby="our-mission">
          <h2 id="our-mission">Our mission</h2>
          <p>To make comfortable, well-fitting menswear, give fashion labels a reliable production partner and help tailors build skills they can use in their own work.</p>
        </section>
        <section aria-labelledby="our-vision">
          <h2 id="our-vision">Our vision</h2>
          <p>To be recognised in Nigeria and internationally for Nigerian menswear and the quality of our garment production.</p>
        </section>
      </div>

      <section className="inner call about-contact" aria-labelledby="about-contact">
        <h2 id="about-contact">Talk to the studio</h2>
        <p>Get a quote for a custom piece, a production run or delivery to your city.</p>
        <a className="btn" href="/contact">Contact us <span aria-hidden="true">→</span></a>
      </section>
    </div>
  );
}
