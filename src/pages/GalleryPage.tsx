import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { GALLERY_CATEGORIES, type GalleryCategory } from '../config/organization';
import { useData } from '../context/DataContext';
import { SafeImage } from '../components/SafeImage';
import { usePageSEO } from '../lib/seo';

const PAGE_SIZE = 9;

export function GalleryPage() {
  const { publishedGallery, loadingPublic } = useData();
  const [selectedCategory, setSelectedCategory] = useState<'All' | GalleryCategory>('All');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  usePageSEO({
    title: 'Moments of Impact – Gallery',
    description:
      'Explore photos from Silver Health Awareness Initiative outreaches, free health screenings, school nutrition workshops, and community partnerships.',
  });

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return publishedGallery;
    return publishedGallery.filter((item) => item.category === selectedCategory);
  }, [publishedGallery, selectedCategory]);

  const visibleItems = filteredItems.slice(0, visibleCount);
  const hasMore = visibleCount < filteredItems.length;

  const handleCategoryChange = (cat: 'All' | GalleryCategory) => {
    setSelectedCategory(cat);
    setVisibleCount(PAGE_SIZE);
    setLightboxIndex(null);
  };

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);

  const showPrev = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return null;
      return (prev - 1 + filteredItems.length) % filteredItems.length;
    });
  }, [filteredItems.length]);

  const showNext = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return null;
      return (prev + 1) % filteredItems.length;
    });
  }, [filteredItems.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') showPrev();
      if (e.key === 'ArrowRight') showNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, showPrev, showNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const deltaX = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (deltaX > 50) showPrev();
    if (deltaX < -50) showNext();
  };

  const activeItem = lightboxIndex !== null ? filteredItems[lightboxIndex] : null;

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
            <span className="text-white font-medium">Gallery</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
            Moments of Impact
          </h1>
          <p className="mt-4 text-base sm:text-lg text-white/85 max-w-2xl leading-relaxed">
            A look at our outreaches, screenings, school programs and community engagements.
          </p>
        </div>
      </section>

      {/* Filter Tabs + Grid */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Interactive Filter Controls */}
          <div
            role="tablist"
            aria-label="Filter gallery by category"
            className="flex flex-wrap items-center gap-2 mb-10 pb-4 border-b border-slate-200"
          >
            {(['All', ...GALLERY_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

          {loadingPublic && filteredItems.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-[4/3] rounded-2xl bg-[#FFF8F0] animate-pulse" />
              ))}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="text-center py-16 bg-[#FFF8F0] rounded-2xl border border-[#E8923A]/20">
              <p className="text-lg font-semibold text-[#1F2A5C]">
                No photos in this category yet.
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Try another category or check back after our next community outreach.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleItems.map((item, idx) => (
                <figure
                  key={item.id}
                  className="group relative rounded-2xl overflow-hidden border border-slate-200 bg-[#FFF8F0] cursor-pointer"
                >
                  <button
                    type="button"
                    onClick={() => openLightbox(idx)}
                    className="block w-full text-left focus-visible:outline-none cursor-pointer"
                    aria-label={`View photo: ${item.caption}`}
                  >
                    <div className="aspect-[4/3] overflow-hidden">
                      <SafeImage
                        src={item.thumbnailUrl || item.imageUrl}
                        alt={item.caption}
                        fallbackTitle={item.category}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <figcaption className="p-4 sm:p-5 bg-white">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                        <span className="font-semibold text-[#4E962C]">{item.category}</span>
                        {item.eventDate && (
                          <>
                            <span aria-hidden="true">&middot;</span>
                            <span>{item.eventDate}</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#1F2A5C] leading-snug line-clamp-2">
                        {item.caption}
                      </p>
                      {item.location && (
                        <p className="mt-1.5 text-xs text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#E8923A] shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.location}</span>
                        </p>
                      )}
                    </figcaption>
                  </button>
                </figure>
              ))}
            </div>
          )}

          {hasMore && (
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="px-7 py-3 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Load More Photos
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal with Keyboard & Mobile Swipe Support */}
      {activeItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gallery photo viewer"
          className="fixed inset-0 z-50 bg-[#151D42]/95 flex flex-col items-center justify-center p-4 sm:p-6"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>

          {filteredItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={showPrev}
                aria-label="Previous image"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={showNext}
                aria-label="Next image"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div className="max-w-4xl w-full flex flex-col items-center">
            <div className="max-h-[72vh] w-full flex items-center justify-center overflow-hidden rounded-xl">
              <SafeImage
                src={activeItem.imageUrl}
                alt={activeItem.caption}
                loading="eager"
                className="max-h-[72vh] w-auto max-w-full object-contain rounded-xl"
              />
            </div>

            <div className="mt-5 max-w-2xl text-center text-white space-y-2">
              <p className="text-sm sm:text-base font-medium leading-relaxed">
                {activeItem.caption}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-white/75">
                <span className="text-[#E8923A] font-semibold">{activeItem.category}</span>
                {activeItem.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    {activeItem.location}
                  </span>
                )}
                {activeItem.eventDate && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {activeItem.eventDate}
                  </span>
                )}
                <span className="tabular-nums">
                  {lightboxIndex + 1} / {filteredItems.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
