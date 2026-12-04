import { type BlogCategory, type BlogPost } from '@/lib/blog';
import BlogCard from './BlogCard';

function blogLink(category: string, search: string) {
  const query = new URLSearchParams();
  if (category) query.set('category', category);
  if (search) query.set('q', search);
  return query.size ? '/blog?' + query.toString() : '/blog';
}

export default function BlogIndex({ heading, posts, categories, filter, search }: {
  heading: string;
  posts: BlogPost[];
  categories: BlogCategory[];
  filter: string;
  search: string;
}) {
  const featured = !filter && !search ? posts[0] : undefined;
  const remaining = featured ? posts.slice(1) : posts;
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

      {posts.length ? <>
        {featured && <div className="sim-blog-featured">
          <BlogCard post={featured} featured
            category={featured.category_id == null ? undefined : categoryNames.get(featured.category_id)} />
        </div>}
        {remaining.length > 0 && <section aria-label={featured ? 'More posts' : 'Articles'} className="sim-blog-cards">
          {remaining.map(post => <BlogCard key={post.slug} post={post}
            category={post.category_id == null ? undefined : categoryNames.get(post.category_id)} />)}
        </section>}
      </> : <div className="sim-blog-empty">
        <p>{filter || search ? 'No articles match your selection.' : 'Studio updates will appear here.'}</p>
        {(filter || search) && <a href="/blog">View all posts</a>}
      </div>}
    </section>
  );
}
