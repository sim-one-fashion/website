-- Release journal covers when the article is publicly visible, including scheduled posts.
-- Other files in the shared private bucket stay accessible to staff only.
create policy public_can_download_published_journal_covers
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'draft-media'
  and name like 'journal/%'
  and exists (
    select 1
    from public.blog_posts as post
    where post.cover_image_path = 'draft:' || objects.name
      and post.status = 'published'
      and post.publish_at <= now()
  )
);
