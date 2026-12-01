import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Search } from 'lucide-react';
import { BLOG_CATEGORIES, type BlogCategory } from '../config/organization';
import { useData } from '../context/DataContext';
import { SafeImage } from '../components/SafeImage';
import { estimateReadingTimeMinutes } from '../lib/sanitize';
import { usePageSEO } from '../lib/seo';

const POSTS_PER_PAGE = 6;

export function BlogListPage() {
  const { publishedPosts, loadingPublic } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | BlogCategory>('All');
  const [currentPage, setCurrentPage] = useState(1);

  usePageSEO({
    title: 'Health Insights & Stories – Blog',
    description:
      'Read practical, jargon-free articles on preventive health, early detection, child nutrition, and community outreach stories from Silver Health Awareness Initiative.',
  });

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedPosts.filter((post) => {
      const matchesCat = selectedCategory === 'All' || post.category === selectedCategory;
      const matchesSearch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [publishedPosts, searchQuery, selectedCategory]);

  const showFeaturedBanner =
    selectedCategory === 'All' && !searchQuery.trim() && currentPage === 1 && filteredPosts.length > 0;

  const featuredPost = useMemo(() => {
    if (!showFeaturedBanner) return null;
    return filteredPosts.find((p) => p.featured) || filteredPosts[0] || null;
  }, [filteredPosts, showFeaturedBanner]);

  const gridPosts = useMemo(() => {
    const remaining = featuredPost
      ? filteredPosts.filter((p) => p.id !== featuredPost.id)
      : filteredPosts;
    return remaining;
  }, [filteredPosts, featuredPost]);

  const totalPages = Math.max(1, Math.ceil(gridPosts.length / POSTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPosts = gridPosts.slice(
    (safePage - 1) * POSTS_PER_PAGE,
    safePage * POSTS_PER_PAGE
  );

  return (
    <div>
      {/* Banner */}
      <section className="bg-[#1F2A5C] text-white py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-white/75 mb-4">
            <Link to="/" className="hover:text-[#E8923A] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-white font-medium">Blog</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
            Health Insights &amp; Stories
          </h1>
          <p className="mt-4 text-base sm:text-lg text-white/85 max-w-2xl leading-relaxed">
            Clear, caring health education, early detection tips, and updates from our outreach
            programmes across Nigeria.
          </p>
        </div>
      </section>

      {/* Search & Category Filters */}
      <section className="py-10 sm:py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 border-b border-slate-200">
            {/* Search Box */}
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search articles, topics, or tags..."
                aria-label="Search blog articles"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm text-[#1F2A5C] focus:border-[#E8923A] focus:outline-none"
              />
            </div>

            {/* Category Filter Buttons */}
            <div
              role="tablist"
              aria-label="Filter articles by category"
              className="flex flex-wrap items-center gap-2"
            >
              {(['All', ...BLOG_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setCurrentPage(1);
                    }}
                    className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#1F2A5C] text-white'
                        : 'bg-[#FFF8F0] text-[#1F2A5C] hover:bg-[#E8923A]/20'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {loadingPublic && publishedPosts.length === 0 ? (
            <div className="py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="h-80 rounded-2xl bg-[#FFF8F0] animate-pulse" />
              ))}
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="my-12 text-center py-16 bg-[#FFF8F0] rounded-2xl border border-[#E8923A]/20">
              <p className="text-lg font-bold text-[#1F2A5C]">No matching articles found</p>
              <p className="text-sm text-slate-600 mt-1">
                Try clearing your search or selecting a different health category.
              </p>
            </div>
          ) : (
            <div className="pt-10 space-y-12">
              {/* Featured Post Spotlight */}
              {featuredPost && (
                <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-[#FFF8F0] rounded-3xl overflow-hidden border border-[#E8923A]/25">
                  <Link
                    to={`/blog/${featuredPost.slug}`}
                    className="lg:col-span-6 block overflow-hidden min-h-[260px]"
                  >
                    <SafeImage
                      src={featuredPost.featuredImage}
                      alt={featuredPost.title}
                      loading="eager"
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                    />
                  </Link>
                  <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mb-3">
                      <span className="font-semibold text-[#E8923A]">Featured Story</span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="font-semibold text-[#4E962C]">{featuredPost.category}</span>
                      <span aria-hidden="true">&middot;</span>
                      <time dateTime={featuredPost.publishedAt}>
                        {new Date(featuredPost.publishedAt).toLocaleDateString('en-NG', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </time>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2A5C] leading-snug mb-3">
                      <Link
                        to={`/blog/${featuredPost.slug}`}
                        className="hover:text-[#E8923A] transition-colors"
                      >
                        {featuredPost.title}
                      </Link>
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
                      {featuredPost.excerpt}
                    </p>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs font-medium text-slate-500">
                        By {featuredPost.author} &middot;{' '}
                        {estimateReadingTimeMinutes(featuredPost.content)} min read
                      </span>
                      <Link
                        to={`/blog/${featuredPost.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F2A5C] hover:text-[#E8923A] transition-colors whitespace-nowrap"
                      >
                        Read More
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              )}

              {/* Article Card Grid */}
              {paginatedPosts.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {paginatedPosts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-white rounded-2xl overflow-hidden border border-slate-200 flex flex-col"
                    >
                      <Link to={`/blog/${post.slug}`} className="block aspect-[4/3] overflow-hidden">
                        <SafeImage
                          src={post.featuredImage}
                          alt={post.title}
                          fallbackTitle={post.title}
                          className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                        />
                      </Link>
                      <div className="p-6 flex flex-col flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2.5">
                          <span className="font-semibold text-[#4E962C]">{post.category}</span>
                          <span aria-hidden="true">&middot;</span>
                          <time dateTime={post.publishedAt}>
                            {new Date(post.publishedAt).toLocaleDateString('en-NG', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </time>
                          <span aria-hidden="true">&middot;</span>
                          <span>{estimateReadingTimeMinutes(post.content)} min read</span>
                        </div>
                        <h3 className="text-lg font-bold text-[#1F2A5C] leading-snug mb-2.5">
                          <Link
                            to={`/blog/${post.slug}`}
                            className="hover:text-[#E8923A] transition-colors"
                          >
                            {post.title}
                          </Link>
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-1 line-clamp-3">
                          {post.excerpt}
                        </p>
                        <Link
                          to={`/blog/${post.slug}`}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F2A5C] hover:text-[#E8923A] transition-colors"
                        >
                          Read More
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <nav
                  aria-label="Blog pagination"
                  className="pt-4 flex items-center justify-center gap-2"
                >
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-[#1F2A5C] disabled:opacity-40 hover:bg-[#FFF8F0] cursor-pointer"
                  >
                    Previous
                  </button>
                  <span className="px-3 text-sm text-slate-600 tabular-nums">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-[#1F2A5C] disabled:opacity-40 hover:bg-[#FFF8F0] cursor-pointer"
                  >
                    Next
                  </button>
                </nav>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
