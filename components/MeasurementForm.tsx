'use client';

import { useState, type FormEvent } from 'react';

const shoulder = ['shoulder', 'Shoulder width', 'Measure across your back from shoulder point to shoulder point.'] as const;
const chest = ['chest', 'Chest circumference', 'Measure around the fullest part of your chest.'] as const;
const neck = ['neck', 'Neck', 'Measure around the base of your neck.'] as const;
const belly = ['belly', 'Belly circumference', 'Measure around the fullest part of your stomach.'] as const;
const sleeve = ['sleeve', 'Sleeve length', 'Measure from your shoulder point to where you want the sleeve to end.'] as const;

const garments = [
  { id: 'kaftan', label: 'Kaftan', fields: [
    ['short-top', 'Short top length', 'Measure from your shoulder to the desired short hem.'],
    ['three-quarter-top', 'Three-quarter top length', 'Measure from your shoulder to the desired three-quarter hem.'],
    ['long-top', 'Long top length', 'Measure from your shoulder to the desired long hem.'],
    chest, belly, neck, shoulder,
    ['short-sleeve', 'Short sleeve length', 'Measure from your shoulder point to the desired end of the short sleeve.'],
    ['three-quarter-sleeve', 'Three-quarter sleeve length', 'Measure from your shoulder point to the desired end of the three-quarter sleeve.'],
    ['long-sleeve', 'Long sleeve length', 'Measure from your shoulder point to the desired end of the long sleeve.'],
    ['band', 'Band', 'Enter the band measurement if you have it, or confirm it with the studio.'],
    ['short-sleeve-base', 'Short sleeve base', 'Measure around your arm where the short sleeve will end.'],
    ['three-quarter-sleeve-base', 'Three-quarter sleeve base', 'Measure around your arm where the three-quarter sleeve will end.'],
    ['long-sleeve-base', 'Long sleeve base', 'Measure around your arm where the long sleeve will end.'],
    ['upper-arm', 'Upper arm', 'Measure around the widest part of your upper arm.'],
    ['lower-arm', 'Lower arm', 'Measure around the widest part of your forearm.'],
    ['hip', 'Hip', 'Measure around the widest part of your hips and seat.'],
  ] },
  { id: 'agbada', label: 'Agbada', fields: [
    ['length', 'Agbada length', 'Measure from your shoulder to the desired hem.'],
    ['sleeve', 'Agbada sleeve length', 'Measure from the centre of your neck to where you want the sleeve to end.'],
    shoulder, chest, neck,
    ['cap', 'Cap size', 'If ordering a cap, measure around your head where the cap will sit.'],
  ] },
  { id: 'suit', label: 'Suit', fields: [
    ['length', 'Jacket length', 'Measure from your shoulder to the desired jacket hem.'],
    shoulder, sleeve, chest, belly, neck,
    ['bicep', 'Upper arm', 'Measure around the widest part of your upper arm.'],
    ['cuff', 'Sleeve opening', 'Measure around a jacket cuff with the fit you want.'],
    ['waistcoat', 'Waistcoat length', 'If ordering a waistcoat, measure from your shoulder to its desired hem.'],
  ] },
  { id: 'trousers', label: 'Trousers', fields: [
    ['length', 'Trouser length', 'Measure from your waistband down the outside of your leg to the desired hem.'],
    ['waist', 'Waist', 'Measure around where you want the waistband to sit.'],
    ['thigh', 'Lap (thigh circumference)', 'Measure around the fullest part of your upper thigh.'],
    ['calf', 'Calf', 'Measure around the widest part of your calf.'],
    ['opening', 'Base (ankle opening)', 'Measure around the hem of a trouser leg with the opening you want.'],
    ['hip', 'Hip', 'Measure around the widest part of your hips and seat.'],
  ] },
] as const;

type GarmentId = (typeof garments)[number]['id'];

export default function MeasurementForm({ whatsapp, email }: { whatsapp: string; email: string }) {
  const [selected, setSelected] = useState<GarmentId[]>([]);
  const [unit, setUnit] = useState('in');
  const [error, setError] = useState('');
  const [channel, setChannel] = useState<'whatsapp' | 'email' | null>(null);
  const help = whatsapp
    ? 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent('Hello SIM One Fashion, I’d like to order custom clothing and need help taking my measurements.')
    : '/contact';

  function select(id: GarmentId, checked: boolean) {
    setSelected(current => checked ? [...current, id] : current.filter(item => item !== id));
    setError('');
    setChannel(null);
  }

  function prepareMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(form);
    const read = (field: string) => String(data.get(field) ?? '').trim();
    const name = read('name');
    const phone = read('phone');
    if (!name || !phone) {
      const field = form.elements.namedItem(!name ? 'name' : 'phone') as HTMLInputElement;
      field.value = '';
      field.reportValidity();
      return;
    }

    const groups = garments.filter(garment => selected.includes(garment.id)).map(garment => ({
      label: garment.label,
      lines: garment.fields.flatMap(([key, label]) => {
        const value = read(garment.id + '-' + key);
        return value ? [label + ': ' + value + ' ' + unit] : [];
      }),
    }));
    const emptyGroup = groups.find(group => !group.lines.length);
    if (emptyGroup) {
      setError('Add a measurement for ' + emptyGroup.label + ' or deselect that garment.');
      return;
    }
    if (!groups.length) {
      setError('Add at least one measurement, or choose “I need help measuring”.');
      form.querySelector<HTMLInputElement>('.measurement-group:not([hidden]) input')?.focus();
      return;
    }

    setError('');
    const subject = 'Custom clothing enquiry';
    const body = [
      'Name: ' + name,
      'Phone: ' + phone,
      ...(read('email') ? ['Email: ' + read('email')] : []),
      ...groups.map(group => [group.label, ...group.lines].join('\n')),
      ...(read('notes') ? ['Design or fit notes: ' + read('notes')] : []),
    ].join('\n\n');

    if (whatsapp && submitter?.getAttribute('value') !== 'email') {
      setChannel('whatsapp');
      window.open('https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(subject + '\n\n' + body), '_blank', 'noopener,noreferrer');
    } else if (email) {
      setChannel('email');
      window.location.href = 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    }
  }

  return (
    <form className="contact-form measurement-form" method="post" onSubmit={prepareMessage} aria-labelledby="measurements">
      <fieldset className="measurement-picker">
        <legend>Choose your garments</legend>
        <p>Choose one or more.</p>
        <div className="measurement-options">
          {garments.map(({ id, label }) => (
            <label key={id}>
              <input type="checkbox" name="garment" value={id} checked={selected.includes(id)}
                onChange={event => select(id, event.target.checked)} aria-controls={'measurement-' + id} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {selected.includes('kaftan') && !selected.includes('trousers') && <p>Ordering a Kaftan set? <button type="button" onClick={() => select('trousers', true)}>Add trouser measurements</button></p>}
      <a className="measurement-help-link" href={help}>I need help measuring</a>

      {selected.length > 0 && <div className="measurement-unit">
        <label>Measurement unit
          <select value={unit} onChange={event => setUnit(event.target.value)}>
            <option value="in">Inches</option>
            <option value="cm">Centimetres</option>
          </select>
        </label>
        <p>Enter the measurements you know. The studio can confirm the rest with you.</p>
      </div>}

      {garments.map(({ id, label, fields }) => {
        const enabled = selected.includes(id);
        return (
          <fieldset key={id} className="measurement-group" id={'measurement-' + id} hidden={!enabled} disabled={!enabled}>
            <legend>{label} measurements</legend>
            <div className="measurement-values">
              {fields.map(([key, name]) => <label key={key}>
                {name}
                <span className="measurement-input">
                  <input name={id + '-' + key} type="number" inputMode="decimal"
                    min={0.01} step="any" max={999} aria-label={name + ' in ' + (unit === 'in' ? 'inches' : 'centimetres')} />
                  <span aria-hidden="true">{unit}</span>
                </span>
              </label>)}
            </div>
            <details className="measurement-instructions">
              <summary>How to measure for {label.toLowerCase()}</summary>
              <dl>{fields.map(([key, name, hint]) => <div key={key}><dt>{name}</dt><dd>{hint}</dd></div>)}</dl>
            </details>
          </fieldset>
        );
      })}

      {selected.length > 0 && <fieldset className="measurement-details">
        <legend>Your details</legend>
        <div className="contact-form-fields">
          <label>Your name<input name="name" autoComplete="name" required maxLength={100} /></label>
          <label>Phone number<input name="phone" type="tel" autoComplete="tel" required maxLength={35} /></label>
          <label>Email (optional)<input name="email" type="email" autoComplete="email" maxLength={150} /></label>
          <label>Design or fit notes (optional)<textarea name="notes" rows={2} maxLength={600} /></label>
        </div>
      </fieldset>}

      {error && <p role="alert">{error}</p>}
      {selected.length > 0 && <div className="contact-form-actions">
        {whatsapp && <button type="submit" value="whatsapp">Send on WhatsApp</button>}
        {email && <button type="submit" value="email" className="measurement-email">Send email</button>}
      </div>}
      {channel && <p role="status">{channel === 'whatsapp' ? 'Send the prepared message to the studio in WhatsApp.' : 'Send the prepared draft from your email app.'}</p>}
    </form>
  );
}
