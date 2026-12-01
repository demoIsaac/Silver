import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Mail,
  Share2,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { SafeImage } from '../components/SafeImage';
import { estimateReadingTimeMinutes, sanitizeRichHtml } from '../lib/sanitize';
import { usePageSEO } from '../lib/seo';

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const { publishedPosts, subscribeNewsletter } = useData();
  const [copied, setCopied] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'saving' | 'done' | 'error'>(
    'idle'
  );
  const [newsletterMessage, setNewsletterMessage] = useState('');

  const post = useMemo(
    () => publishedPosts.find((p) => p.slug === slug) || null,
    [publishedPosts, slug]
  );

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const sameCategory = publishedPosts.filter(
      (p) => p.id !== post.id && p.category === post.category
    );
    const others = publishedPosts.filter((p) => p.id !== post.id && p.category !== post.category);
    return [...sameCategory, ...others].slice(0, 3);
  }, [post, publishedPosts]);

  const articleJsonLd = useMemo(() => {
    if (!post) return undefined;
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      description: post.metaDescription || post.excerpt,
      author: {
        '@type': 'Person',
        name: post.author,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Silver Health Awareness Initiative',
        url: 'https://www.silverhealthawareness.com',
      },
      datePublished: post.publishedAt,
      dateModified: post.updatedAt || post.publishedAt,
      articleSection: post.category,
    };
  }, [post]);

  usePageSEO({
    title: post ? post.metaTitle || post.title : 'Article Not Found',
    description: post
      ? post.metaDescription || post.excerpt
      : 'The health awareness article you requested could not be found.',
    image: post?.featuredImage,
    type: 'article',
    jsonLd: articleJsonLd,
  });

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="text-3xl font-bold text-[#1F2A5C] mb-3">Article Not Found</h1>
        <p className="text-slate-600 mb-7">
          This article may have been moved or unpublished. Explore our latest health guides instead.
        </p>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#E8923A] text-white font-semibold text-sm hover:bg-[#CC7620] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Health Blog
        </Link>
      </div>
    );
  }

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(post.title);
  const readingMinutes = estimateReadingTimeMinutes(post.content);
  const sanitizedContent = sanitizeRichHtml(post.content);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterStatus('saving');
    setNewsletterMessage('');
    try {
      await subscribeNewsletter(newsletterEmail);
      setNewsletterStatus('done');
      setNewsletterMessage('Thank you for subscribing! You will receive our latest health guides.');
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus('error');
      setNewsletterMessage(
        err instanceof Error ? err.message : 'Could not complete signup. Please check your email.'
      );
    }
  };

  return (
    <article className="bg-white">
      {/* Header Band */}
      <header className="bg-[#FFF8F0] border-b border-[#E8923A]/15 py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 mb-5">
            <Link to="/" className="hover:text-[#1F2A5C]">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <Link to="/blog" className="hover:text-[#1F2A5C]">
              Blog
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[#1F2A5C] font-medium truncate">{post.category}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-slate-600 mb-3">
            <span className="font-semibold text-[#4E962C]">{post.category}</span>
            <span aria-hidden="true">&middot;</span>
            <time dateTime={post.publishedAt}>
              {new Date(post.publishedAt).toLocaleDateString('en-NG', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </time>
            <span aria-hidden="true">&middot;</span>
            <span>{readingMinutes} min read</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-[#1F2A5C] leading-tight">
            {post.title}
          </h1>

          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">{post.excerpt}</p>

          <div className="mt-6 pt-5 border-t border-[#E8923A]/20 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm">
              <span className="font-bold text-[#1F2A5C]">{post.author}</span>
              {post.authorRole && <span className="text-slate-500"> &middot; {post.authorRole}</span>}
            </div>

            {/* Share Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1 mr-1">
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                Share:
              </span>
              <a
                href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#1F2A5C] hover:border-[#25D366] transition-colors"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#1F2A5C] hover:border-[#1F2A5C] transition-colors"
              >
                Facebook
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#1F2A5C] hover:border-[#1F2A5C] transition-colors"
              >
                X
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#1F2A5C] hover:border-[#1F2A5C] transition-colors"
              >
                LinkedIn
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#1F2A5C] hover:border-[#E8923A] transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#4E962C]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Featured Image + Reading Column */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {post.featuredImage && (
          <div className="rounded-2xl overflow-hidden border border-slate-200 mb-10">
            <SafeImage
              src={post.featuredImage}
              alt={post.title}
              loading="eager"
              className="w-full max-h-[500px] object-cover"
            />
          </div>
        )}

        <div
          className="article-prose max-w-3xl mx-auto"
          dangerouslySetInnerHTML={{ __html: sanitizedContent }}
        />

        {/* Tags */}
        {post.tags.length > 0 && (
          <div className="max-w-3xl mx-auto mt-10 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-[#1F2A5C]">Topics:</span>
            {post.tags.map((tag, i) => (
              <span key={tag}>
                {tag}
                {i < post.tags.length - 1 ? ' · ' : ''}
              </span>
            ))}
          </div>
        )}

        {/* Author Box */}
        <div className="max-w-3xl mx-auto mt-10 p-6 sm:p-8 rounded-2xl bg-[#FFF8F0] border border-[#E8923A]/20 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div
            className="w-14 h-14 rounded-full bg-[#1F2A5C] text-white font-bold flex items-center justify-center border-2 border-[#E8923A] shrink-0"
            aria-hidden="true"
          >
            {post.author
              .split(' ')
              .slice(0, 2)
              .map((part) => part[0])
              .join('')
              .toUpperCase()}
          </div>
          <div>
            <p className="text-xs font-semibold text-[#4E962C]">Written by</p>
            <h2 className="text-lg font-bold text-[#1F2A5C]">{post.author}</h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              {post.authorRole
                ? `${post.authorRole} at Silver Health Awareness Initiative, sharing clear and encouraging health guidance for Nigerian families.`
                : 'Health educator with Silver Health Awareness Initiative, committed to preventive wellness and accessible community health education.'}
            </p>
          </div>
        </div>

        {/* Newsletter Signup */}
        <div className="max-w-3xl mx-auto mt-10 p-7 sm:p-9 rounded-2xl bg-[#1F2A5C] text-white">
          <div className="flex items-start gap-3 mb-4">
            <Mail className="w-6 h-6 text-[#E8923A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-white">Stay Informed on Community Health</h2>
              <p className="text-sm text-white/80 mt-1">
                Receive plain-language wellness tips and invitations to our free neighbourhood
                screenings.
              </p>
            </div>
          </div>
          <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-3 mt-5">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              className="flex-1 px-4 py-3 rounded-lg bg-white text-[#1F2A5C] text-sm focus:outline-none"
            />
            <button
              type="submit"
              disabled={newsletterStatus === 'saving'}
              className="px-6 py-3 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {newsletterStatus === 'saving' ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
          {newsletterMessage && (
            <p
              className={`mt-3 text-xs font-medium ${
                newsletterStatus === 'error' ? 'text-amber-200' : 'text-[#A8E68C]'
              }`}
            >
              {newsletterMessage}
            </p>
          )}
        </div>
      </div>

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <section className="bg-[#FFF8F0] border-t border-[#E8923A]/15 py-14 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4 mb-8">
              <h2 className="text-2xl font-bold text-[#1F2A5C]">Related Articles</h2>
              <Link
                to="/blog"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F2A5C] hover:text-[#E8923A]"
              >
                All Articles
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedPosts.map((related) => (
                <article
                  key={related.id}
                  className="bg-white rounded-2xl overflow-hidden border border-slate-200 flex flex-col"
                >
                  <Link to={`/blog/${related.slug}`} className="block aspect-[4/3] overflow-hidden">
                    <SafeImage
                      src={related.featuredImage}
                      alt={related.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </Link>
                  <div className="p-5 flex flex-col flex-1">
                    <p className="text-xs font-semibold text-[#4E962C] mb-1.5">
                      {related.category}
                    </p>
                    <h3 className="text-base font-bold text-[#1F2A5C] leading-snug mb-2">
                      <Link
                        to={`/blog/${related.slug}`}
                        className="hover:text-[#E8923A] transition-colors"
                      >
                        {related.title}
                      </Link>
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2 flex-1">{related.excerpt}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
