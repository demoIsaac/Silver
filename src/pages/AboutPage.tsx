import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Activity,
  Apple,
  ArrowRight,
  ChevronRight,
  HeartPulse,
  School,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Users,
} from 'lucide-react';
import { PARTNER_PLACEHOLDERS, TEAM_MEMBERS } from '../config/organization';
import { useData } from '../context/DataContext';
import { SafeImage } from '../components/SafeImage';
import { usePageSEO } from '../lib/seo';

const DEDICATED_ITEMS = [
  {
    title: 'Access to Healthcare',
    detail: 'Connecting communities with practical guidance, local clinics, and timely referrals.',
    icon: Stethoscope,
  },
  {
    title: 'Nutritional Education',
    detail: 'Equipping parents, teachers, and children with affordable everyday meal guidance.',
    icon: Apple,
  },
  {
    title: 'Preventive Health Programs',
    detail: 'Interactive awareness workshops that encourage healthy routines before illness starts.',
    icon: ShieldCheck,
  },
  {
    title: 'Early Intervention & Detection',
    detail: 'Free blood pressure, blood sugar, and wellness screenings in accessible public spaces.',
    icon: Activity,
  },
];

const CORE_VALUES = [
  {
    title: 'Prevention First',
    description: 'We focus on education and early habits that stop avoidable illness before it takes root.',
  },
  {
    title: 'Inclusion',
    description: 'Every person deserves clear health guidance and compassionate care regardless of background.',
  },
  {
    title: 'Community',
    description: 'We listen to local voices and build programmes alongside the neighbourhoods we serve.',
  },
  {
    title: 'Integrity',
    description: 'We steward every partnership, volunteer hour, and donation with honesty and transparency.',
  },
  {
    title: 'Sustainability',
    description: 'We share practical knowledge that families and schools can keep using for generations.',
  },
];

const WHO_WE_SERVE = [
  {
    title: 'Children & Schools',
    description:
      'Interactive classroom talks, hygiene workshops, and nutrition education that help young learners stay focused and grow strong.',
    icon: School,
  },
  {
    title: 'Women & Families',
    description:
      'Supportive maternal wellness sessions, family nutrition tips, and accessible preventive screenings for caregivers and elders.',
    icon: HeartPulse,
  },
  {
    title: 'Underserved & Rural Communities',
    description:
      'Mobile outreach clinics bringing compassionate health educators, screening equipment, and care navigation directly to remote areas.',
    icon: Users,
  },
];

export function AboutPage() {
  const { settings } = useData();
  const teamPhotos = [
    settings.teamPhoto1,
    settings.teamPhoto2,
    settings.teamPhoto3,
    settings.teamPhoto4,
  ];

  usePageSEO({
    title: 'About Us',
    description:
      'Learn about Silver Health Awareness Initiative—our mission, vision, core values, team, and dedication to preventive health and community wellness across Nigeria.',
  });

  return (
    <div>
      {/* 1. Page Banner with Title and Breadcrumb */}
      <section className="bg-[#1F2A5C] text-white py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-white/75 mb-4">
            <Link to="/" className="hover:text-[#E8923A] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-white font-medium">About Us</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">About Us</h1>
          <p className="mt-4 text-base sm:text-lg text-white/85 max-w-2xl leading-relaxed">
            Promoting wellness through clear education, early detection, and heartfelt community
            partnerships across Nigeria.
          </p>
        </div>
      </section>

      {/* 2. Who We Are */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-sm font-semibold text-[#6DBE45]">Who We Are</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1F2A5C]">
              Good Health Begins With Knowledge
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              At Silver Health Awareness Initiative, we are committed to promoting wellness through
              education, support, and guidance. We believe that good health begins with knowledge,
              and that every individual, regardless of background or location, deserves access to
              the information and care needed to live well.
            </p>
            <p className="text-base text-slate-600 leading-relaxed">
              From neighbourhood screening booths to primary school classrooms, our volunteers and
              clinical partners translate essential health facts into everyday steps families can
              trust and put into action immediately.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-slate-200">
              <SafeImage
                src={
                  settings.aboutImageUrl ||
                  '/src/assets/images/gallery_community_outreach_1796078648641.jpg'
                }
                alt="Silver Health Awareness Initiative volunteers talking warmly with mothers and families during outreach"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3 & 4. Mission & Vision */}
      <section className="py-16 sm:py-20 bg-[#FFF8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl p-8 sm:p-10 border border-[#E8923A]/25">
            <p className="text-sm font-semibold text-[#E8923A] mb-2">Our Mission</p>
            <h2 className="text-2xl font-bold text-[#1F2A5C] mb-4">
              Empowering Preventive Action
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              To empower individuals and communities with the knowledge, resources, and care needed
              to prioritize preventive health, encourage early detection, and embrace sustainable
              wellness practices, fostering a healthier and stronger society.
            </p>
          </div>
          <div className="bg-[#1F2A5C] text-white rounded-2xl p-8 sm:p-10">
            <p className="text-sm font-semibold text-[#6DBE45] mb-2">Our Vision</p>
            <h2 className="text-2xl font-bold text-white mb-4">A Healthier Tomorrow for All</h2>
            <p className="text-base text-white/90 leading-relaxed">
              A future where everyone has the opportunity to grow up healthy, strong, and reach
              their full potential.
            </p>
          </div>
        </div>
      </section>

      {/* 5 & 6. What We Are Dedicated To + Our Approach */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-7">
              <p className="text-sm font-semibold text-[#6DBE45] mb-2">Our Commitment</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2A5C] mb-8">
                What We Are Dedicated To
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {DEDICATED_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="p-6 rounded-2xl bg-[#FFF8F0]/70 border border-[#E8923A]/15"
                    >
                      <Icon className="w-6 h-6 text-[#E8923A] mb-3" aria-hidden="true" />
                      <h3 className="text-base font-bold text-[#1F2A5C] mb-1.5">{item.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#FFF8F0] rounded-2xl p-8 sm:p-10 border border-[#E8923A]/20">
              <Sprout className="w-8 h-8 text-[#6DBE45] mb-4" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#E8923A] mb-2">Our Approach</p>
              <h2 className="text-2xl font-bold text-[#1F2A5C] mb-4">
                Collaboration That Lasts
              </h2>
              <p className="text-base text-slate-700 leading-relaxed mb-6">
                By collaborating with partners and stakeholders, we work to bridge healthcare gaps
                and create lasting change in the communities we serve.
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                We partner directly with local health centres, school headteachers, community
                leaders, and volunteer clinicians so every outreach leaves behind reliable local
                referral pathways and ongoing health literacy.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Core Values (Five Cards) */}
      <section className="py-16 sm:py-24 bg-[#FFF8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-sm font-semibold text-[#E8923A] mb-2">What Guides Us</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1F2A5C]">
              Our Core Values
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {CORE_VALUES.map((val, idx) => (
              <motion.div
                key={val.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 flex flex-col"
              >
                <span className="text-xs font-bold text-[#E8923A] tabular-nums mb-2">
                  0{idx + 1}.
                </span>
                <h3 className="text-base font-bold text-[#1F2A5C] mb-2">{val.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{val.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Who We Serve */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-semibold text-[#6DBE45] mb-2">Our Reach</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1F2A5C]">
              Who We Serve
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {WHO_WE_SERVE.map((group) => {
              const Icon = group.icon;
              return (
                <div
                  key={group.title}
                  className="rounded-2xl p-8 bg-white border border-slate-200/90"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#FFF8F0] text-[#E8923A] flex items-center justify-center mb-5">
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-bold text-[#1F2A5C] mb-3">{group.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{group.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. Team Section */}
      <section className="py-16 sm:py-24 bg-[#FFF8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-sm font-semibold text-[#E8923A] mb-2">Leadership &amp; Care</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1F2A5C]">
              Meet Our Team
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600">
              Dedicated health educators, nurses, physicians, and community coordinators driving our
              mission forward.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
            {TEAM_MEMBERS.map((member, idx) => {
              const photoUrl = teamPhotos[idx];
              return (
                <div
                  key={member.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 text-center flex flex-col items-center"
                >
                  {photoUrl ? (
                    <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[#E8923A] mb-4 shrink-0">
                      <SafeImage
                        src={photoUrl}
                        alt={`${member.name} — ${member.role}`}
                        fallbackTitle={member.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className={`w-24 h-24 rounded-full ${member.accentBg} text-white flex items-center justify-center text-xl font-bold border-4 border-[#E8923A] mb-4 shrink-0`}
                      aria-hidden="true"
                    >
                      {member.initials}
                    </div>
                  )}
                  <h3 className="text-lg font-bold text-[#1F2A5C]">{member.name}</h3>
                  <p className="text-xs font-semibold text-[#4E962C] mt-1 mb-3">{member.role}</p>
                  <p className="text-sm text-slate-600 leading-relaxed">{member.bio}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Partners & Sponsors */}
      <section className="py-14 sm:py-16 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm font-semibold text-slate-500 mb-8">
            Our Community Partners &amp; Sponsors
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {PARTNER_PLACEHOLDERS.map((partner) => (
              <div
                key={partner.name}
                className="rounded-xl border border-slate-200 bg-[#FFF8F0]/40 px-4 py-5 text-center flex flex-col items-center justify-center"
              >
                <span className="text-sm font-bold text-[#1F2A5C]">{partner.name}</span>
                <span className="text-xs text-slate-500 mt-1">{partner.sector}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. CTA Band */}
      <section className="bg-[#1F2A5C] text-white py-16 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white">
            Become a volunteer or partner
          </h2>
          <p className="mt-4 text-base text-white/85 max-w-xl mx-auto leading-relaxed">
            Help us expand preventive screenings, school nutrition talks, and community health
            education to more families across Nigeria.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/contact?subject=Volunteer"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap"
            >
              Join as a Volunteer
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/contact?subject=Partnership"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border-2 border-white/80 hover:bg-white hover:text-[#1F2A5C] text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap"
            >
              Partner With Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
