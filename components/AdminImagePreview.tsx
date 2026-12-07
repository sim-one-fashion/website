'use client';

import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { replacedJournalCover } from '@/lib/journal-cover-replacement';

export default function AdminImagePreview({ db, path, alt }: {
  db: SupabaseClient; path: string; alt: string;
}) {
  const [preview, setPreview] = useState<{ path: string; url: string } | null>(null);
  const replacement = path === 'draft:journal/' + replacedJournalCover.file ? replacedJournalCover.url : '';
  useEffect(() => {
    if (replacement || !path.startsWith('draft:')) return;
    let active = true;
    void db.storage.from('draft-media').createSignedUrl(path.slice(6), 600).then(({ data }) => {
      if (active && data) setPreview({ path, url: data.signedUrl });
    });
    return () => { active = false; };
  }, [db, path, replacement]);

  const source = replacement || (path.startsWith('draft:')
    ? (preview?.path === path ? preview.url : '')
    : path.startsWith('/studio/') ? path : db.storage.from('public-media').getPublicUrl(path).data.publicUrl);

  return source ? <img className="admin-image-preview" src={source} alt={alt} loading="lazy" /> : null;
}
