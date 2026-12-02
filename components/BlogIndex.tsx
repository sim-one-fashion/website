import { media } from '@/lib/studio';

type Category = { id: string | number; name: string };
type Post = {
  slug: string;
  title: string;
  excerpt?: string | null;
  cover_image_path?: string | null;
  category_id?: Category['id'] | null;
  publish_at?: string | null;
};

const dateFormat = new Intl.DateTimeFormat('en-NG', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});

function blogLink(category: string, search: string) {
  const query = new URLSearchParams();
  if (category) query.set('category', category);
  if (search) query.set('q', search);
  return query.size ? '/blog?' + query.toString() : '/blog';
}

export default function BlogIndex({ heading, posts, categories, filter, search }: {
  heading: string;
  posts: Post[];
  categories: Category[];
  filter: string;
  search: string;
}) {
  const featured = posts.length === 1 && !filter && !search;
  const categoryNames = new Map(categories.map(category => [category.id, category.name]));

  return (
    <section className="sim-blog-index" aria-labelledby="sim-blog-title">
      <div className="sim-blog-intro">
        <h1 id="sim-blog-title">{heading}</h1>
        <p>Menswear advice, offers and updates from the SIM One studio.</p>
      </div>

      <div className="sim-blog-tools">
        {categories.length > 0 && <nav className="sim-blog-categories" aria-label="Blog categories">
          <a href={blogLink('', search)} aria-current={!filter ? 'page' : undefined}>All posts</a>
          {categories.map(category => <a key={category.id} href={blogLink(category.name, search)}
            aria-current={filter === category.name ? 'page' : undefined}>{category.name}</a>)}
        </nav>}
        <form className="sim-blog-search" action="/blog" method="get" role="search" aria-label="Search the blog">
          {filter && <input type="hidden" name="category" value={filter} />}
          <input type="search" name="q" aria-label="Search articles" placeholder="Search articles" defaultValue={search} />
          <button className="btn" type="submit">Search</button>
        </form>
      </div>

      {posts.length ? <div className={featured ? 'sim-blog-cards sim-blog-featured' : 'sim-blog-cards'}>
        {posts.map((post, index) => {
          const category = post.category_id == null ? undefined : categoryNames.get(post.category_id);
          const date = post.publish_at ? new Date(post.publish_at) : null;
          return <article className="sim-blog-card" key={post.slug}>
            <a href={'/blog/' + encodeURIComponent(post.slug)}>
              {post.cover_image_path && <div className="sim-blog-cover">
                <img src={media(post.cover_image_path)} alt="" loading={index < 3 ? 'eager' : 'lazy'} />
              </div>}
              <div className="sim-blog-card-copy">
                {(category || (date && Number.isFinite(date.valueOf()))) && <div className="sim-blog-meta">
                  {category && <span className="sim-blog-label">{category}</span>}
                  {post.publish_at && date && Number.isFinite(date.valueOf()) &&
                    <time dateTime={post.publish_at}>{dateFormat.format(date)}</time>}
                </div>}
                <h2>{post.title}</h2>
                {post.excerpt && <p>{post.excerpt}</p>}
              </div>
            </a>
          </article>;
        })}
      </div> : <div className="sim-blog-empty">
        <p>{filter || search ? 'No articles match your selection.' : 'Studio updates will appear here.'}</p>
        {(filter || search) && <a href="/blog">View all posts</a>}
      </div>}
    </section>
  );
}
