'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Eye, EyeOff } from 'lucide-react';
import FabricPriceFields from '@/components/FabricPriceFields';
import { fabricOptions } from '@/lib/fabric-options';
import AdminImagePreview from '@/components/AdminImagePreview';
import BrandLogo from '@/components/BrandLogo';
import JournalAdmin from '@/components/JournalAdmin';
import { projectUrl, publishableKey } from '@/lib/project';
import { sections } from '@/lib/studio';
import profiles from '@/lib/social-profiles.json';
import { whatsappNumber } from '@/lib/public-settings';
import './admin.css';

const db = createClient(projectUrl, publishableKey);
const navigation = {
  overview: { label: 'Overview', description: 'Choose what you want to work on.' },
  products: { label: 'Products', description: 'Add clothing, upload photos and set prices.' },
  product_categories: { label: 'Product categories', description: 'Organise the clothing collection.' },
  site_reviews: { label: 'Site reviews', description: 'Add, edit or remove reviews shown on the homepage.' },
  blog_posts: { label: 'Blog posts', description: 'Write, publish or schedule articles.' },
  blog_categories: { label: 'Blog categories', description: 'Group posts by topic.' },
  academy_programmes: { label: 'Academy', description: 'Manage training programmes and fees.' },
  site_sections: { label: 'Website pages', description: 'Edit page headings and descriptions.' },
  business_settings: { label: 'Business details', description: 'Update contact details and the site announcement.' },
} as const;
type Tab = keyof typeof navigation;
type Table = Exclude<Tab, 'overview'>;
type PageCopy = { title: string; description: string };
type Entry = {
  id?: string | number; name?: string; title?: string; slug?: string; status?: string;
  rating?: number; source?: string;
  section_key?: string; description?: string; price_kobo?: number; fee_kobo?: number;
  category_id?: string; fabric_options?: unknown; image_paths?: string[]; cover_image_path?: string;
  registration_details?: string; draft_content?: PageCopy; published_content?: PageCopy;
  social_links?: Record<string, string | null>; email?: string; phone?: string; whatsapp_phone?: string; address?: string; announcement?: string;
};
const groups: { label: string; tabs: Tab[] }[] = [
  { label: 'Store', tabs: ['products', 'product_categories'] },
  { label: 'Blog', tabs: ['blog_posts', 'blog_categories'] },
  { label: 'Website', tabs: ['site_reviews', 'academy_programmes', 'site_sections', 'business_settings'] },
];
const singular: Partial<Record<Table, string>> = {
  site_reviews: 'review', products: 'product', product_categories: 'category', blog_categories: 'category',
  academy_programmes: 'programme', site_sections: 'page', business_settings: 'business details',
};
const editablePages = {
  home: 'Homepage',
  'custom-clothing': 'Custom clothing', 'bulk-production': 'Bulk production', academy: 'Academy',
  '48-hour-production': '48-hour production', about: 'About Us',
};

function slugify(text: string) {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function errorMessage(error: unknown) {
  return error && typeof error === 'object' && 'message' in error
    ? String(error.message) : 'Something went wrong. Please try again.';
}

async function compress(file: File) {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('Image conversion failed.')), 'image/webp', .84,
  ));
}

function Field({ name, label, value, type = 'text', required = false }: {
  name: string; label: string; value?: string | number | null; type?: string; required?: boolean;
}) {
  return <label>{label}<input name={name} type={type} defaultValue={value ?? ''} required={required}
    min={type === 'number' ? 0 : undefined} step={type === 'number' ? '.01' : undefined} /></label>;
}

function PasswordField({ recovery }: { recovery: boolean }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return <div className="admin-password">
    <label htmlFor="admin-password">{recovery ? 'New password' : 'Password'}</label>
    <span className="admin-password-field">
      <input id="admin-password" name="password" type={visible ? 'text' : 'password'}
        autoComplete={recovery ? 'new-password' : 'current-password'} required />
      <button type="button" className="admin-password-toggle" aria-label={visible ? 'Hide password' : 'Show password'}
        aria-controls="admin-password" onClick={() => setVisible(value => !value)}>
        <Icon size={20} aria-hidden="true" />
      </button>
    </span>
  </div>;
}

function Area({ name, label, value }: { name: string; label: string; value?: string }) {
  return <label>{label}<textarea name={name} defaultValue={value ?? ''} /></label>;
}

function entryLabel(entry: Entry) {
  return entry.name || entry.title || editablePages[entry.section_key as keyof typeof editablePages] || entry.section_key || 'Business details';
}

function entryStatus(entry: Entry) {
  if (entry.section_key) return entry.published_content ? 'Published' : 'Draft';
  return entry.status ? entry.status[0].toUpperCase() + entry.status.slice(1) : '';
}

export default function Admin() {
  const [user, setUser] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [membership, setMembership] = useState<{ user: string; role: string } | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [tab, setTab] = useState<Tab>('overview');
  const [rows, setRows] = useState<Entry[]>([]);
  const [entry, edit] = useState<Entry | null>(null);
  const [cats, setCats] = useState<Entry[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [revision, refresh] = useState(0);
  const [filter, setFilter] = useState('');
  const processing = useRef(false);

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((event, session) => {
      setUser(session?.user.id || '');
      setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (!session) {
        setMembership(null);
        setRecovery(false);
        setTab('overview');
        edit(null);
        setRows([]);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void db.from('staff_members').select('role').eq('user_id', user).maybeSingle().then(({ data, error }) => {
      if (!active) return;
      setMembership({ user, role: data?.role || '' });
      if (!data) setMessage(error?.message || 'This account needs a staff role.');
    });
    return () => { active = false; };
  }, [user]);

  const role = membership?.user === user ? membership.role : '';
  useEffect(() => {
    if (!role || tab === 'overview' || tab === 'blog_posts') return;
    let active = true;
    void (async () => {
      const [result, options] = await Promise.all([
        db.from(tab).select('*'),
        tab === 'products' ? db.from('product_categories').select('id,name').order('name') : null,
      ]);
      if (!active) return;
      if (result.error || options?.error) setMessage(result.error?.message || options?.error?.message || '');
      let list: Entry[] = result.data || [];
      if (tab === 'site_sections') {
        list = Object.keys(editablePages).map(key => {
          const [title, description] = key === 'testimonials' ? ['', ''] : sections[key as keyof typeof sections];
          return list.find(row => row.section_key === key) || { section_key: key, draft_content: { title, description } };
        });
      } else {
        list.sort((left, right) => entryLabel(left).localeCompare(entryLabel(right)));
      }
      setRows(list);
      setCats(options?.data || []);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [role, tab, revision]);

  function openTab(next: Tab) {
    if (busy || next === tab) return;
    setTab(next);
    setLoading(next !== 'overview' && next !== 'blog_posts');
    setRows([]);
    setFilter('');
    setMessage('');
    edit(null);
  }

  async function run(action: () => Promise<void>) {
    if (processing.current) return;
    processing.current = true;
    setBusy(true);
    setMessage('');
    try { await action(); }
    catch (error) { setMessage(errorMessage(error)); }
    finally {
      processing.current = false;
      setBusy(false);
    }
  }

  async function auth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email') || '').trim();
    const password = String(fields.get('password') || '');
    const mode = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
    await run(async () => {
      if (mode === 'activate') {
        if (!email) throw new Error('Enter your staff email address.');
        const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + '/admin' } });
        if (error) throw error;
        setMessage('Check your inbox for the activation link.');
      } else if (mode === 'reset') {
        if (!email) throw new Error('Enter your email address.');
        const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/admin' });
        if (error) throw error;
        setMessage('Check your inbox for a recovery link.');
      } else if (recovery) {
        const { error } = await db.auth.updateUser({ password });
        if (error) throw error;
        setRecovery(false);
        setMessage('Password updated.');
      } else {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    });
  }

  const review = tab === 'site_reviews';
  const product = tab === 'products';
  const category = tab === 'product_categories' || tab === 'blog_categories';
  const academy = tab === 'academy_programmes';
  const section = tab === 'site_sections';
  const settings = tab === 'business_settings';

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!entry || tab === 'overview' || tab === 'blog_posts') return;
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) || '').trim();
    const label = read('label');
    await run(async () => {
      let payload: Record<string, unknown> = {};
      if (settings) {
        for (const key of ['email', 'phone', 'address', 'announcement', 'whatsapp_phone']) payload[key] = read(key) || null;
        if (read('whatsapp_phone') && !whatsappNumber(read('whatsapp_phone'))) throw new Error('Enter a WhatsApp number with its country code.');
        const socialLinks = { ...entry.social_links };
        for (const profile of profiles) {
          const href = read(profile.icon);
          if (href && (!/^https:\/\//i.test(href) || !URL.canParse(href))) throw new Error('Enter a full HTTPS link for ' + profile.name + '.');
          socialLinks[profile.icon] = href || null;
        }
        payload.social_links = socialLinks;
        if (payload.whatsapp_phone) payload.whatsapp_phone = whatsappNumber(payload.whatsapp_phone);
        payload.id = 1;
      } else if (review) {
        if (!label || !read('description')) throw new Error('Enter the reviewer name and their review.');
        const changed = entry.name !== label || entry.description !== read('description') || entry.rating !== Number(read('rating'));
        payload = { name: label, description: read('description'), rating: Number(read('rating')), status: read('status'),
          source: changed ? 'Customer review' : entry.source || 'Customer review' };
      } else if (section) {
        const copy = { title: label, description: read('description') };
        if (entry.section_key === 'testimonials' && read('status') === 'published' && !copy.description) {
          throw new Error('Enter the customer’s quote before publishing.');
        }
        payload = { section_key: entry.section_key, draft_content: copy };
        if (read('status') === 'unpublished') payload.published_content = null;
        if (read('status') === 'published') payload.published_content = copy;
      } else {
        const slug = entry.slug || slugify(label);
        if (!label || !slug) throw new Error('Enter a name with at least one letter or number.');
        payload = { [product || category ? 'name' : 'title']: label, slug };
        if (!category) payload.status = read('status');
        if (product) {
          payload.category_id = read('category_id') || null;
          const fabricNames = form.getAll('fabric_name');
          const fabricPrices = form.getAll('fabric_price');
          const fabrics = form.getAll('fabric_id').map((id, index) => ({
            id, name: String(fabricNames[index] ?? '').trim(), price: Math.round(Number(fabricPrices[index]) * 100),
          }));
          if (fabricOptions(fabrics).length !== fabrics.length) throw new Error('Enter a name and a valid price for every fabric.');
          if (new Set(fabrics.map(fabric => fabric.name.toLowerCase())).size !== fabrics.length) {
            throw new Error('Use a different name for each fabric option.');
          }
          payload.fabric_options = fabrics;
          let paths = (entry.image_paths || []).filter(path => !form.getAll('remove').includes(path));
          const newPhotos: string[] = [];
          const published = read('status') === 'published';
          const bucket = published ? 'public-media' : 'draft-media';
          for (const file of form.getAll('photos')) {
            if (!(file instanceof File) || !file.size) continue;
            const blob = await compress(file);
            const path = crypto.randomUUID() + '.webp';
            const { error } = await db.storage.from(bucket).upload(path, blob);
            if (error) throw error;
            newPhotos.push((published ? '' : 'draft:') + path);
          }
          paths = form.has('new_cover') ? [...newPhotos, ...paths] : [...paths, ...newPhotos];
          if (published) paths = await Promise.all(paths.map(async path => {
            if (!path.startsWith('draft:')) return path;
            const { data, error } = await db.storage.from('draft-media').download(path.slice(6));
            if (error) throw error;
            const target = crypto.randomUUID() + '.webp';
            const uploaded = await db.storage.from('public-media').upload(target, data);
            if (uploaded.error) throw uploaded.error;
            return target;
          }));
          payload.image_paths = paths;
          payload.price_kobo = !fabrics.length && read('price') ? Math.round(Number(read('price')) * 100) : null;
          payload.description = read('description');
        }
        if (academy) {
          payload.fee_kobo = read('price') ? Math.round(Number(read('price')) * 100) : null;
          payload.description = read('description');
          payload.registration_details = read('registration_details');
        }
      }
      const query = section || settings ? db.from(tab).upsert(payload)
        : entry.id ? db.from(tab).update(payload).eq('id', entry.id) : db.from(tab).insert(payload);
      const { data, error } = await query.select();
      if (error) throw error;
      if (!data?.length) throw new Error('This entry could not be saved. Check your staff access.');
      edit(null);
      refresh(value => value + 1);
      setMessage('Saved.');
    });
  }

  function deleteEntry() {
    if (!entry?.id || tab === 'overview' || !confirm('Delete this entry permanently?')) return;
    const id = entry.id;
    void run(async () => {
      const { error } = await db.from(tab).delete().eq('id', id);
      if (error) throw error;
      edit(null);
      refresh(value => value + 1);
      setMessage('Deleted.');
    });
  }

  const status = message ? <p className="admin-notice" role="status">{message}</p> : null;
  const title = navigation[tab].label;
  const noun = tab === 'overview' ? '' : singular[tab] || 'entry';
  const visibleRows = rows.filter(row => entryLabel(row).toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <main className="admin admin-workspace">
      <div className="admin-topbar">
        <div className="admin-brand"><BrandLogo /><span>Studio admin</span></div>
        {user && !recovery && <button className="admin-secondary" type="button" disabled={busy} onClick={() => void run(async () => {
          const { error } = await db.auth.signOut(); if (error) throw error;
        })}>Sign out</button>}
      </div>
      {!authReady ? <p role="status">Opening the admin panel…</p> : !user || recovery ? (
        <section className="admin-login">
          <h1>{recovery ? 'Set a new password' : 'Staff sign in'}</h1>
          {status}
          <form onSubmit={auth} method="post">
            {!recovery && <Field name="email" label="Staff email" type="email" required />}
            <PasswordField key={recovery ? 'recovery' : 'sign-in'} recovery={recovery} />
            <button disabled={busy}>{recovery ? 'Save password' : 'Sign in'}</button>
            {!recovery && <details className="admin-login-help">
              <summary>Need help signing in?</summary>
              <div className="admin-actions">
                <button className="admin-secondary" disabled={busy} value="reset" formNoValidate>Reset password</button>
                <button className="admin-secondary" disabled={busy} value="activate" formNoValidate>Send staff activation link</button>
              </div>
            </details>}
          </form>
        </section>
      ) : !role ? <section className="admin-login"><h1>Staff access</h1>{status || <p role="status">Checking your staff access…</p>}</section> : (
        <div className="admin-layout">
          <nav className="admin-navigation" aria-label="Admin sections">
            <button type="button" aria-current={tab === 'overview' ? 'page' : undefined} onClick={() => openTab('overview')}>Overview</button>
            {groups.map(group => <div className="admin-nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.tabs.filter(key => key !== 'business_settings' || role === 'owner').map(key =>
                <button type="button" key={key} aria-current={key === tab ? 'page' : undefined}
                  onClick={() => openTab(key)} disabled={busy}>{navigation[key].label}</button>)}
            </div>)}
          </nav>
          <section className="admin-content" aria-label={title}>
            <div className="admin-section-heading">
              <div><h1>{title}</h1><p>{navigation[tab].description}</p></div>
              {tab !== 'overview' && tab !== 'blog_posts' && !entry && !section && !loading && (!settings || !rows.length) &&
                <button type="button" onClick={() => { setMessage(''); edit({}); }}>Add {noun}</button>}
            </div>
            {status}
            {tab === 'overview' ? (
              <div className="admin-shortcuts">
                {(['products', 'blog_posts', 'blog_categories', 'site_reviews', 'academy_programmes', 'site_sections', ...(role === 'owner' ? ['business_settings'] : [])] as Tab[]).map(key =>
                  <button type="button" className="admin-shortcut" key={key} onClick={() => openTab(key)}>
                    <strong>{navigation[key].label}</strong><span>{navigation[key].description}</span>
                  </button>)}
              </div>
            ) : tab === 'blog_posts' ? <JournalAdmin db={db} /> : entry ? (
              <form className="admin-editor" key={entry.id || entry.section_key || 'new'} onSubmit={save} method="post">
                <h2>{settings ? 'Business details' : entry.id || section ? 'Edit ' + noun : 'Add ' + noun}</h2>
                <fieldset disabled={busy}>
                  {settings ? <>
                    <Field name="whatsapp_phone" label="WhatsApp number with country code" value={entry.whatsapp_phone} type="tel" />
                    <Field name="phone" label="Phone" value={entry.phone} type="tel" />
                    <Field name="email" label="Email" value={entry.email} type="email" />
                    <Field name="address" label="Address" value={entry.address} />
                    <Area name="announcement" label="Website announcement" value={entry.announcement} />
                    {profiles.map(profile => <Field key={profile.icon} name={profile.icon} label={profile.name + ' link'}
                      type="url" value={entry.social_links && Object.hasOwn(entry.social_links, profile.icon) ? entry.social_links[profile.icon] : profile.href} />)}
                  </> : <>
                    <Field name="label" label={review ? 'Reviewer name' : entry.section_key === 'testimonials' ? 'Customer name or attribution' : section ? 'Page heading' : academy ? 'Programme name' : product ? 'Product name' : 'Category name'}
                      value={entry.name || entry.title || entry.draft_content?.title || entry.published_content?.title} required />
                    {review && <label>Star rating<select name="rating" defaultValue={entry.rating || 5}>
                      {[5,4,3,2,1].map(value => <option value={value} key={value}>{value}</option>)}
                    </select></label>}
                    {product && <div className="admin-field-row">
                      <label>Category<select name="category_id" defaultValue={entry.category_id || ''}>
                        <option value="">Uncategorised</option>
                        {cats.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                      </select></label>
                      <Field name="price" label="Price in naira (for products without fabric options)" value={entry.price_kobo != null ? entry.price_kobo / 100 : ''} type="number" />
                    </div>}
                    {product && <FabricPriceFields options={fabricOptions(entry.fabric_options)} />}
                    {academy && <Field name="price" label="Fee in naira (optional)" value={entry.fee_kobo != null ? entry.fee_kobo / 100 : ''} type="number" />}
                    {!category && <Area name="description" label={review ? 'Review text' : entry.section_key === 'testimonials' ? 'Customer quote' : product ? 'Description and sizes' : 'Description'}
                      value={entry.description || entry.draft_content?.description || entry.published_content?.description} />}
                    {academy && <Area name="registration_details" label="Duration, eligibility and registration" value={entry.registration_details} />}
                    {product && <>
                      <label>Add photos<input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple /></label>
                      {(entry.image_paths?.length ?? 0) > 0 &&
                        <label className="admin-photo-option"><input type="checkbox" name="new_cover" />Use the first new photo as the main image</label>}
                      {(entry.image_paths || []).map((path, index) =>
                        <label className="admin-photo-option" key={path}>
                          <AdminImagePreview db={db} path={path} alt={index === 0 ? "Current main photo" : "Existing product photo " + (index + 1)} />
                          <input type="checkbox" name="remove" value={path} />{index === 0 ? 'Remove main photo' : 'Remove photo ' + (index + 1)}
                        </label>)}
                    </>}
                    {!category && <label>Visibility<select name="status" defaultValue={entry.status || 'draft'}>
                      <option value="draft">{section ? 'Save changes as draft' : 'Draft'}</option>
                      <option value="published">{section ? 'Publish changes' : 'Published'}</option>
                      {section && entry.published_content && <option value="unpublished">Unpublish</option>}
                      {!section && <option value="archived">Archived</option>}
                    </select></label>}
                  </>}
                  <div className="admin-actions">
                    <button>{busy ? 'Saving…' : 'Save changes'}</button>
                    <button className="admin-secondary" type="button" onClick={() => { edit(null); setMessage(''); }}>Cancel</button>
                    {entry.id && !settings && <button className="admin-danger" type="button" onClick={deleteEntry}>Delete</button>}
                  </div>
                </fieldset>
              </form>
            ) : loading ? <p role="status">Loading {title.toLowerCase()}…</p> : <>
              {!settings && rows.length > 0 && <label className="admin-filter">Search {title.toLowerCase()}
                <input type="search" value={filter} onChange={event => setFilter(event.target.value)} />
              </label>}
              {!visibleRows.length && <p>{rows.length ? 'No entries match your search.' : 'No entries yet.'}</p>}
              <div className="admin-records">{visibleRows.map(row => <article className="admin-record" key={row.id || row.section_key}>
                <div><strong>{entryLabel(row)}</strong>{entryStatus(row) && <p>{entryStatus(row)}</p>}</div>
                <button className="admin-secondary" type="button" aria-label={'Edit ' + entryLabel(row)}
                  onClick={() => { setMessage(''); edit(row); }}>Edit</button>
              </article>)}</div>
            </>}
          </section>
        </div>
      )}
    </main>
  );
}
