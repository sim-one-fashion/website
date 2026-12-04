import { articlePresentation, formatBlogDate, type BlogPost } from '@/lib/blog';
import { media } from '@/lib/studio';

export default function BlogCard({ post, category, featured = false, titleLevel = 2 }: {
  post: BlogPost;
  category?: string;
  featured?: boolean;
  titleLevel?: 2 | 3;
}) {
  const presentation = articlePresentation(post);
  const label = category || presentation.category;
  const date = formatBlogDate(post.publish_at);
  const Title = titleLevel === 2 ? 'h2' : 'h3';

  return <article className="sim-blog-card">
    <a href={'/blog/' + encodeURIComponent(post.slug)}>
      {presentation.cover && <div className="sim-blog-cover">
        <img src={media(presentation.cover)} alt="" loading={featured ? 'eager' : 'lazy'} />
      </div>}
      <div className="sim-blog-card-copy">
        {(label || date) && <div className="sim-blog-meta">
          {label && <span className="sim-blog-label">{label}</span>}
          {date && <time dateTime={post.publish_at || undefined}>{date}</time>}
        </div>}
        <Title>{post.title}</Title>
        {(presentation.introduction || post.excerpt) && <p>{presentation.introduction || post.excerpt}</p>}
      </div>
    </a>
  </article>;
}
