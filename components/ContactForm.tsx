'use client';

import { useState, type FormEvent } from 'react';

export default function ContactForm({ email, whatsapp }: { email: string; whatsapp: string }) {
  const [channel, setChannel] = useState<'email' | 'whatsapp' | null>(null);
  if (!email && !whatsapp) return null;

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(form);
    const read = (field: string) => String(data.get(field) ?? '').trim();
    const name = read('name');
    const message = read('message');
    if (!name || !message) {
      const field = form.elements.namedItem(name ? 'message' : 'name') as HTMLInputElement | HTMLTextAreaElement;
      field.value = '';
      field.reportValidity();
      return;
    }

    const subject = read('subject') || 'General enquiry';
    const body = [
      'Name: ' + name,
      'Reply email: ' + read('email'),
      '',
      message,
    ].join('\n');

    if (whatsapp && (submitter?.getAttribute('value') === 'whatsapp' || !email)) {
      setChannel('whatsapp');
      window.open('https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(subject + '\n\n' + body), '_blank', 'noopener,noreferrer');
    } else if (email) {
      setChannel('email');
      window.location.href = 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    }
  }

  return (
    <form className="contact-form" method="post" onSubmit={send} aria-label="Send an enquiry">
      <div className="contact-form-fields">
        <div className="contact-form-short-fields">
          <label>Your name<input name="name" placeholder="Type your name" autoComplete="name" required maxLength={100} /></label>
          <label>Your email<input name="email" placeholder="Type your email" type="email" autoComplete="email" required maxLength={150} /></label>
          <label>Subject<input name="subject" placeholder="Type your subject" required maxLength={120} /></label>
        </div>
        <label className="contact-form-message">Message
          <textarea name="message" placeholder="Type your message…" rows={4} required maxLength={1500} />
        </label>
      </div>
      <div className="contact-form-actions">
        {whatsapp && <button type="submit" value="whatsapp">Send WhatsApp message</button>}
        {email && <button type="submit" value="email">Send email</button>}
      </div>
      {channel && <p role="status">{channel === 'email' ? 'Complete sending in your email app.' : 'Complete sending in WhatsApp.'}</p>}
    </form>
  );
}
