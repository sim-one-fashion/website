import Markdown from 'react-markdown';
import { articlePresentation, formatBlogDate, type BlogPost } from '@/lib/blog';
import { media } from '@/lib/studio';
import BlogCard from './BlogCard';

export default function BlogArticle({ post, category, recent }: {
  post: BlogPost;
  category?: string;
  recent: BlogPost[];
}) {
  const presentation = articlePresentation(post);
  const date = formatBlogDate(post.publish_at);
  const copy = post.body?.text || '';
  const excerpt = post.excerpt?.trim();
  const deck = presentation.introduction || (excerpt && !copy.trimStart().startsWith(excerpt) ? excerpt : null);

  return <div className="sim-article">
    <a className="sim-article-back" href="/blog">Back to Blog</a>
    <article aria-labelledby="sim-article-title">
      <div className="sim-article-heading">
        <p className="sim-article-category">{category || presentation.category || 'News and updates'}</p>
        <h1 id="sim-article-title">{post.title}</h1>
        {deck && <p className="sim-article-deck">{deck}</p>}
        <div className="sim-article-byline">
          <span>SIM One Fashion</span>
          {date && <time dateTime={post.publish_at || undefined}>{date}</time>}
        </div>
      </div>
      {presentation.cover && <figure className={'sim-article-cover' + (post.cover_image_path ? '' : ' sim-article-studio-cover')}>
        <img src={media(presentation.cover)} alt={presentation.coverAlt} fetchPriority="high" />
      </figure>}
      <div className="sim-article-layout">
        <div className="sim-article-copy"><Markdown>{copy}</Markdown></div>
        <div className="sim-article-collection">
          <img src="/studio/black-agbada.webp" alt="" loading="lazy" />
          <div>
            <h2>Explore the collection</h2>
            <a href="/shop" className="btn">Shop menswear</a>
          </div>
        </div>
      </div>
    </article>
    {recent.length > 0 && <section className="sim-article-more" aria-labelledby="sim-article-more-title">
      <h2 id="sim-article-more-title">More from the Blog</h2>
      <div className="sim-blog-cards">
        {recent.map(other => <BlogCard key={other.slug} post={other} titleLevel={3} />)}
      </div>
    </section>}
  </div>;
}
