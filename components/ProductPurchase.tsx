import { fabricOptions } from '@/lib/fabric-options';
import { money } from '@/lib/studio';

type Product = { slug: string; name: string; price_kobo: number | null; fabric_options?: unknown };

export default function ProductPurchase({ product, detail, fabric }: { product: Product; detail: boolean; fabric?: string }) {
  const options = fabricOptions(product.fabric_options);
  const { slug, name, price_kobo: price } = product;
  const href = '/shop/' + slug;
  if (options.length) {
    const prices = options.map(option => option.price);
    const low = Math.min(...prices);
    const high = Math.max(...prices);
    const range = <span data-store-price={low} data-store-price-max={high}>
      {low === high ? money(low) : money(low) + ' – ' + money(high)}
    </span>;

    if (!detail) return <div className="store-buy">
      <strong className="store-price">{range}</strong>
      <a href={href} className="store-fabric-link">Choose fabric</a>
    </div>;

    const selected = options.find(option => option.id === fabric);
    return <div className="store-buy store-fabric" data-store-buy="" data-slug={slug} data-name={name}>
      <strong className="store-price">{range}</strong>
      <fieldset>
        <legend>Choose your fabric</legend>
        {options.map(option => <label key={option.id}>
          <input type="radio" name="fabric" value={option.id}
            defaultChecked={selected?.id === option.id} data-fabric-name={option.name} data-fabric-price={option.price} />
          <span>{option.name}</span>
          <strong data-store-price={option.price}>{money(option.price)}</strong>
        </label>)}
      </fieldset>
      <small>Custom extras are quoted separately before payment.</small>
      <strong className="store-fabric-selected" data-fabric-total hidden={!selected} role="status">
        <span>Selected price</span> <span data-store-price={selected?.price ?? low}>{money(selected?.price ?? low)}</span>
      </strong>
      <button type="button" disabled>Add to cart</button>
    </div>;
  }

  if (price === null || !Number.isSafeInteger(price) || price <= 0) return <p className="store-price-on-enquiry">Price on enquiry</p>;
  return <div className="store-buy" data-store-buy="" data-slug={slug} data-name={name} data-price={price}>
    <span className="store-price" data-store-price={price}>{money(price)}</span>
    <button type="button">Add to cart</button>
  </div>;
}
