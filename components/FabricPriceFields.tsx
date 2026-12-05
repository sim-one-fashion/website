'use client';

import { useState } from 'react';
import type { FabricOption } from '@/lib/fabric-options';

export default function FabricPriceFields({ options }: { options: FabricOption[] }) {
  const [rows, setRows] = useState(options.map(({ id, name, price }) => ({ id, name, price: String(price / 100) })));
  return <div className="admin-fabrics">
    <h3>Fabric prices</h3>
    <p>When a product has fabric options, the collection shows their price range and customers choose a fabric before ordering.</p>
    {rows.map((row, index) => <div className="admin-field-row" key={row.id}>
      <input type="hidden" name="fabric_id" value={row.id} />
      <label>Fabric {index + 1}<input name="fabric_name" defaultValue={row.name} required maxLength={100} /></label>
      <label>Price in naira<input name="fabric_price" type="number" min=".01" step=".01" defaultValue={row.price} required /></label>
      <button type="button" className="admin-secondary" aria-label={'Remove fabric ' + (index + 1)}
        onClick={() => setRows(current => current.filter(item => item.id !== row.id))}>Remove</button>
    </div>)}
    <button type="button" className="admin-secondary" onClick={() => {
      const row = { id: crypto.randomUUID(), name: '', price: '' };
      setRows(current => [...current, row]);
    }}>Add fabric option</button>
  </div>;
}
