import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Activity,
  Apple,
  ArrowRight,
  BookOpen,
  HeartHandshake,
  Stethoscope,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { BrandLogo } from '../components/BrandLogo';
import { SafeImage } from '../components/SafeImage';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { HERO_IMAGE_URL } from '../lib/seedData';
import { estimateReadingTimeMinutes } from '../lib/sanitize';
import { usePageSEO } from '../lib/seo';

const WHAT_WE_DO_ITEMS = [
  {
    title: 'Health Education & Awareness',
    description:
      'Practical workshops in neighbourhoods, schools, markets, and community centres that help families make confident everyday health choices.',
    icon: BookOpen,
    iconTint: 'bg-[#FFF8F0] text-[#E8923A]',
  },
  {
    title: 'Early Detection & Screening',
    description:
      'Free blood pressure, blood sugar, and preventive health checks that spot silent warning signs early when care is simplest and most effective.',
    icon: Activity,
    iconTint: 'bg-[#EEF7E9] text-[#4E962C]',
  },
  {
    title: 'Nutritional Education',
    description:
      'Guidance for parents, children, and schools on building balanced, nourishing meals using fresh, affordable local Nigerian foods.',
    icon: Apple,
    iconTint: 'bg-[#FFF8F0] text-[#E8923A]',
  },
  {
    title: 'Access to Care',
    description:
      'Bridging healthcare gaps by connecting underserved families with trusted clinics, referrals, and compassionate ongoing follow-up support.',
    icon: Stethoscope,
    iconTint: 'bg-[#EEF1F8] text-[#1F2A5C]',
  },
];

export function HomePage() {
  const { settings, publishedGallery, publishedPosts, loadingPublic } = useData();

  const heroImage = settings.heroImageUrl || HERO_IMAGE_URL;

  usePageSEO({
    title: 'Silver Health Awareness Initiative – Promoting Wellness. Empowering Communities.',
    description:
      'Silver Health Awareness Initiative promotes preventive health, early detection, nutritional education, and sustainable community wellness across Nigeria.',
    image: heroImage,
  });

  const featuredGallery = (() => {
    const featured = publishedGallery.filter((g) => g.featured);
    const combined = [...featured, ...publishedGallery.filter((g) => !g.featured)];
    return combined.slice(0, 6);
  })();

  const recentPosts = publishedPosts.slice(0, 3);

  const impactStats = [
    {
      label: 'Community Members Reached',
      value: settings.impactMembersReached,
      suffix: '+',
    },
    {
      label: 'Preventive Screenings Conducted',
      value: settings.impactScreenings,
      suffix: '+',
    },
    {
      label: 'Children Reached in Schools',
      value: settings.impactChildrenReached,
      suffix: '+',
    },
    {
      label: 'Active Partners & Volunteers',
      value: settings.impactPartnersVolunteers,
      suffix: '+',
    },
  ];

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-[#1F2A5C] text-white">
        <div className="absolute inset-0">
          <SafeImage
            src={heroImage}
            alt="Smiling Nigerian school children with a Silver Health Awareness Initiative community health educator"
            loading="eager"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1F2A5C]/92 via-[#1F2A5C]/78 to-[#1F2A5C]/55" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl">
            <div className="mb-6">
              <BrandLogo size="lg" variant="light" showWordmark={false} />
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.12] tracking-tight text-white">
              Promoting Wellness. Empowering Communities.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-white/90 leading-relaxed max-w-xl">
              Silver Health Awareness Initiative is committed to preventive health, early detection
              and sustainable wellness for a healthier, stronger society.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/contact?subject=Volunteer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white font-semibold text-base transition-colors whitespace-nowrap"
              >
                Get Involved
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg border-2 border-white/85 text-white hover:bg-white hover:text-[#1F2A5C] font-semibold text-base transition-colors whitespace-nowrap"
              >
                Learn More
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Intro Strip */}
      <section className="bg-[#FFF8F0] border-b border-[#E8923A]/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 text-center">
          <p className="text-lg sm:text-xl font-medium text-[#1F2A5C] leading-relaxed">
            We empower individuals and communities with the knowledge, resources, and care needed
            to prioritize preventive health, encourage early detection, and embrace sustainable
            wellness practices.
          </p>
        </div>
      </section>

      {/* 3. What We Do */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-semibold text-[#6DBE45] mb-2">Our Core Programmes</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1F2A5C]">
              What We Do
            </h2>
            <p className="mt-3 text-slate-600 text-base leading-relaxed">
              Every outreach combines approachable health education with practical screening and
              follow-up care tailored for everyday Nigerian families.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHAT_WE_DO_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  className="bg-white rounded-2xl p-7 border border-slate-200/90 hover:border-[#E8923A]/50 transition-colors flex flex-col"
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${item.iconTint}`}
                  >
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-[#1F2A5C] mb-2.5">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed flex-1">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Mission Highlight Band */}
      <section className="bg-[#1F2A5C] text-white py-16 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <HeartHandshake className="w-10 h-10 text-[#6DBE45] mx-auto mb-5" aria-hidden="true" />
          <p className="text-xl sm:text-2xl lg:text-3xl font-semibold leading-snug text-white">
            &ldquo;Our goal is to build a future where everyone has the opportunity to grow up
            healthy, strong, and reach their full potential.&rdquo;
          </p>
        </div>
      </section>

      {/* 5. Impact Counters */}
      <section className="bg-[#FFF8F0] py-16 sm:py-20 border-b border-[#E8923A]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-sm font-semibold text-[#E8923A] mb-2">Growing Community Impact</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2A5C]">
              Together, We Are Making Wellness Accessible
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {impactStats.map((stat) => (
              <div
                key={stat.label}
                className="bg-white rounded-2xl p-6 sm:p-8 text-center border border-[#E8923A]/20"
              >
                <div className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-[#1F2A5C] tracking-tight">
                  <AnimatedCounter target={stat.value} suffix={stat.suffix} />
                </div>
                <p className="mt-2.5 text-sm font-medium text-slate-600 leading-snug">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Gallery Preview (Circular Orange-Bordered Frames echoing organisation flyer) */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-sm font-semibold text-[#6DBE45] mb-2">Moments of Impact</p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1F2A5C]">
                In the Heart of Our Communities
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1F2A5C] hover:text-[#E8923A] transition-colors whitespace-nowrap"
            >
              View Full Gallery
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {loadingPublic && featuredGallery.length === 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-square rounded-full bg-[#FFF8F0] animate-pulse border-4 border-[#E8923A]/30"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 sm:gap-8">
              {featuredGallery.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                  className="flex flex-col items-center text-center group"
                >
                  <Link
                    to="/gallery"
                    className="block w-full max-w-[190px] aspect-square rounded-full overflow-hidden border-4 border-[#E8923A] p-1 bg-white transition-transform duration-200 group-hover:scale-[1.03]"
                    aria-label={item.caption}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden">
                      <SafeImage
                        src={item.thumbnailUrl || item.imageUrl}
                        alt={item.caption}
                        fallbackTitle={item.category}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </Link>
                  <p className="mt-3 text-xs font-semibold text-[#1F2A5C]">{item.category}</p>
                  {item.location && (
                    <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{item.location}</p>
                  )}
                </motion.div>
              ))}
            </div>
          )}

          <div className="mt-12 text-center">
            <Link
              to="/gallery"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#FFF8F0] hover:bg-[#E8923A] text-[#1F2A5C] hover:text-white border border-[#E8923A]/40 font-semibold text-sm transition-colors"
            >
              View Full Gallery
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Latest from the Blog */}
      <section className="py-16 sm:py-24 bg-[#FFF8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-sm font-semibold text-[#E8923A] mb-2">
                Health Insights &amp; Stories
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1F2A5C]">
                Latest from Our Blog
              </h2>
            </div>
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1F2A5C] hover:text-[#E8923A] transition-colors whitespace-nowrap"
            >
              Read All Articles
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {recentPosts.map((post, idx) => (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 flex flex-col"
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
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Call-to-Action Band (Navy background) */}
      <section className="bg-[#1F2A5C] text-white py-16 sm:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-4xl font-bold text-white leading-tight">
            Join us in building a healthier community.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-white/85 max-w-2xl mx-auto leading-relaxed">
            Whether you give your time at a weekend screening, partner through your school or
            company, or fund essential screening kits, your support reaches families directly.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/contact?subject=Volunteer"
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap"
            >
              Volunteer
            </Link>
            <Link
              to="/contact?subject=Partnership"
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg bg-[#6DBE45] hover:bg-[#4E962C] text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap"
            >
              Partner With Us
            </Link>
            <Link
              to="/contact?subject=Donation"
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg border-2 border-white/80 hover:bg-white hover:text-[#1F2A5C] text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap"
            >
              Donate
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
