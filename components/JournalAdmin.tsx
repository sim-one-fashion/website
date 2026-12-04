'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import Markdown from 'react-markdown';
import AdminImagePreview from './AdminImagePreview';

type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: { text?: string };
  status: 'draft' | 'published' | 'archived';
  publish_at: string | null;
  cover_image_path: string | null;
  category_id: string | null;
};
type Category = { id: string; name: string };

const lagosDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'short',
});

function publicationStatus(post: Post) {
  if (post.status !== 'published') return post.status === 'draft' ? 'Draft' : 'Archived';
  const time = post.publish_at ? new Date(post.publish_at) : null;
  if (!time) return 'Published';
  return (time.getTime() > Date.now() ? 'Scheduled for ' : 'Published ') + lagosDate.format(time) + ' WAT';
}

export default function JournalAdmin({ db }: { db: SupabaseClient }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [entry, setEntry] = useState<Partial<Post> | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([
      db.from('blog_posts').select('*').order('created_at', { ascending: false }),
      db.from('blog_categories').select('id,name').order('name'),
    ]).then(([articles, options]) => {
      if (!active) return;
      if (articles.error || options.error) {
        setNotice(articles.error?.message || options.error?.message || 'Unable to load blog posts.');
      }
      setPosts(articles.data || []);
      setCategories(options.data || []);
      setLoading(false);
    });
    return () => { active = false; };
  }, [db, revision]);

  if (entry) {
    return <ArticleEditor key={entry.id || 'new'} db={db} entry={entry} categories={categories}
      onClose={() => setEntry(null)}
      onSave={message => {
        setEntry(null);
        setNotice(message);
        setLoading(true);
        setRevision(value => value + 1);
      }}
    />;
  }

  return <>
    {(loading || notice) && <p role="status">{loading ? 'Loading blog posts…' : notice}</p>}
    <button type="button" onClick={() => setEntry({})} disabled={loading}>New post</button>
    {!loading && !posts.length && <p>No blog posts yet.</p>}
    <div className="admin-post-list">{posts.map(post => <article key={post.id} className="admin-post-row">
      <div><strong>{post.title}</strong><p>{publicationStatus(post)}</p></div>
      <div className="admin-actions">
        <button className="admin-secondary" type="button" onClick={() => setEntry(post)} aria-label={'Edit ' + post.title}>Edit</button>
        {post.status === 'published' && post.publish_at && Date.parse(post.publish_at) <= Date.now() &&
          <a href={'/blog/' + post.slug}>View post</a>}
      </div>
    </article>)}</div>
  </>;
}

function ArticleEditor({ db, entry, categories, onClose, onSave }: {
  db: SupabaseClient;
  entry: Partial<Post>;
  categories: Category[];
  onClose: () => void;
  onSave: (notice: string) => void;
}) {
  const [body, setBody] = useState(entry.body?.text || '');
  const [preview, setPreview] = useState(false);
  const [mode, setMode] = useState(
    entry.status === 'published' && entry.publish_at && Date.parse(entry.publish_at) > Date.now()
      ? 'schedule' : entry.status || 'draft',
  );
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const scheduled = mode === 'schedule';
  const storedTime = entry.publish_at
    ? new Date(Date.parse(entry.publish_at) + 3_600_000).toISOString().slice(0, 16) : '';

  const undo = useRef<string[]>([]);
  const redo = useRef<string[]>([]);
  function change(next: string) {
    if (next === body) return;
    undo.current = [...undo.current.slice(-99), body];
    redo.current = [];
    setBody(next);
  }
  function history(back: boolean) {
    const from = back ? undo.current : redo.current;
    const to = back ? redo.current : undo.current;
    const next = from.pop();
    if (next !== undefined) { to.push(body); setBody(next); }
  }

  async function insertPhoto(file?: File) {
    const field = editor.current;
    if (!file || !field || locked.current) return;
    if (!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setMessage('Choose a JPEG, PNG, WebP or AVIF image under 5 MB.');
      return;
    }
    const start = field.selectionStart, end = field.selectionEnd;
    const description = window.prompt('Describe the photo for readers', '');
    if (description === null) return;
    const alt = description.replace(/[\[\]\\\r\n]/g, ' ');
    locked.current = true;
    setBusy(true);
    setMessage('');
    try {
      const bucket = db.storage.from('public-media');
      const path = crypto.randomUUID() + '.' + (file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1]);
      const { error } = await bucket.upload(path, file, { contentType: file.type });
      if (error) throw error;
      const url = bucket.getPublicUrl(path).data.publicUrl;
      change(body.slice(0,start) + '\n\n![' + alt + '](' + url + ')\n\n' + body.slice(end));
    } catch {
      setMessage('The photo could not be uploaded. Your article text is still here.');
    } finally { locked.current = false; setBusy(false); }
  }

  function format(before: string, after: string, placeholder: string) {
    const field = editor.current;
    if (!field) return;
    const { selectionStart, selectionEnd } = field;
    const selected = body.slice(selectionStart, selectionEnd) || placeholder;
    change(body.slice(0, selectionStart) + before + selected + after + body.slice(selectionEnd));
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(selectionStart + before.length, selectionStart + before.length + selected.length);
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    const fields = new FormData(event.currentTarget);
    const value = (name: string) => String(fields.get(name) || '').trim();
    const title = value('title');
    const slug = entry.slug || title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const time = scheduled ? new Date(value('publish_at') + ':00+01:00') : null;
    if (!title || !slug) return setMessage('Enter a title containing letters or numbers.');
    if ((scheduled || mode === 'published') && !body.trim()) return setMessage('Write the article before publishing.');
    if (scheduled && (!time || !Number.isFinite(time.getTime()) || time.getTime() <= Date.now())) {
      return setMessage('Choose a future publication time in West Africa Time.');
    }

    locked.current = true;
    setBusy(true);
    setMessage('');
    let uploaded: string | undefined;
    try {
      let cover = fields.has('remove_cover') ? null : entry.cover_image_path || null;
      const file = fields.get('cover');
      if (file instanceof File && file.size) {
        if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 5 * 1024 * 1024) {
          throw new Error('Choose a JPEG, PNG, WebP or AVIF image under 5 MB.');
        }
        const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
        const path = 'journal/' + crypto.randomUUID() + '.' + extension;
        const { error } = await db.storage.from('draft-media').upload(path, file, { contentType: file.type });
        if (error) throw error;
        uploaded = path;
        cover = 'draft:' + path;
      }
      const payload = {
        title, slug, excerpt: value('excerpt'), body: { ...entry.body, text: body },
        category_id: value('category') || null, cover_image_path: cover,
        status: scheduled ? 'published' : mode,
        publish_at: time?.toISOString() || (mode === 'published'
          ? (entry.publish_at && Date.parse(entry.publish_at) <= Date.now() ? entry.publish_at : new Date().toISOString())
          : null),
      };
      const query = entry.id
        ? db.from('blog_posts').update(payload).eq('id', entry.id)
        : db.from('blog_posts').insert(payload);
      const result = await query.select('id').maybeSingle();
      if (result.error) {
        // A server-side rejection means the upload was never attached.
        if (uploaded && result.status >= 400 && result.status < 500) {
          await db.storage.from('draft-media').remove([uploaded]);
        }
        if (result.error.code === '23505') throw new Error('An article already uses this title’s URL. Choose a different title.');
        throw result.error;
      }
      if (!result.data) throw new Error('The article could not be saved. Check your staff access.');
      onSave(scheduled && time ? 'Scheduled for ' + lagosDate.format(time) + ' WAT.'
        : mode === 'published' ? 'Article published.' : mode === 'archived' ? 'Article archived.' : 'Draft saved.');
    } catch (error) {
      setMessage(error && typeof error === 'object' && 'message' in error ? String(error.message) : 'Unable to save the article.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return <form className="admin-post-editor" onSubmit={save} method="post">
    <h2>{entry.id ? "Edit post" : "New post"}</h2>
    <fieldset disabled={busy}>
      <label>Article title<input name="title" defaultValue={entry.title} required /></label>
      <label>Summary<textarea name="excerpt" defaultValue={entry.excerpt} /></label>
      <label>Blog category<select name="category" defaultValue={entry.category_id || ''}>
        <option value="">Uncategorised</option>
        {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select></label>
      <div className="admin-actions" role="group" aria-label="Article formatting">
        <button type="button" disabled={preview} onClick={() => format('**', '**', 'bold text')}>Bold</button>
        <button type="button" disabled={preview} onClick={() => format('_', '_', 'italic text')}>Italic</button>
        <button type="button" disabled={preview} onClick={() => format('\n\n## ', '\n\n', 'Heading')}>Heading</button>
        <button type="button" disabled={preview} onClick={() => format('\n\n- ', '\n\n', 'List item')}>List item</button>
        <button type="button" disabled={preview} onClick={() => {
          const url = window.prompt('Paste the link address (https://…)')?.trim();
          if (!url) return;
          try {
            const link = new URL(url);
            if (!['http:', 'https:'].includes(link.protocol)) throw new Error();
            format('[', '](<' + link.href + '>)', 'Link text');
          } catch { setMessage('Enter a full http or https link.'); }
        }}>Link</button>
        <button type="button" disabled={preview} onClick={() => format('\n\n### ', '\n\n', 'Subheading')}>Subheading</button>
        <button type="button" disabled={preview || !undo.current.length} onClick={() => history(true)}>Undo</button>
        <button type="button" disabled={preview || !redo.current.length} onClick={() => history(false)}>Redo</button>
        <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? 'Edit text' : 'Preview article'}</button>
      </div>
      {!preview && <label>Insert a public photo at the cursor<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        void insertPhoto(file);
      }} /></label>}
      {preview ? <div className="sim-article-copy" aria-label="Article preview"><Markdown>{body || 'Your article is empty.'}</Markdown></div>
        : <label>Article body<textarea ref={editor} value={body} onChange={event => change(event.target.value)} onKeyDown={event => {
          if ((event.ctrlKey || event.metaKey) && ['z','y'].includes(event.key.toLowerCase())) {
            event.preventDefault();
            history(event.key.toLowerCase() === 'z' && !event.shiftKey);
          }
        }} rows={12} /></label>}
      {entry.cover_image_path && <AdminImagePreview db={db} path={entry.cover_image_path} alt="Current blog cover" />}
      <label>{entry.cover_image_path ? 'Replace cover image' : 'Cover image'}<input type="file" name="cover" accept="image/jpeg,image/png,image/webp,image/avif" /></label>
      {entry.cover_image_path && <label>Remove current cover<input type="checkbox" name="remove_cover" /></label>}
      <label>Publication<select value={mode} onChange={event => setMode(event.target.value)}>
        <option value="draft">Save as draft</option>
        <option value="published">{entry.status === 'published' && entry.publish_at && Date.parse(entry.publish_at) <= Date.now() ? 'Keep published' : 'Publish now'}</option>
        <option value="schedule">Schedule</option>
        {entry.id && <option value="archived">Archive</option>}
      </select></label>
      {scheduled && <label>Publish time (WAT, UTC+1)<input type="datetime-local" name="publish_at" defaultValue={storedTime} required /></label>}
      {message && <p className="admin-notice" role="status">{message}</p>}
      <div className="admin-actions">
        <button>{busy ? 'Saving…' : entry.id ? 'Save changes' : 'Save post'}</button>
        <button className="admin-secondary" type="button" onClick={onClose}>Cancel</button>
      </div>
    </fieldset>
  </form>;
}
