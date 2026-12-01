export interface OrganizationConfig {
  name: string;
  shortName: string;
  tagline: string;
  domain: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  website: string;
  address: string;
  workingHours: string;
  facebookUrl: string;
  instagramUrl: string;
  twitterUrl: string;
  linkedinUrl: string;
  impactMembersReached: number;
  impactScreenings: number;
  impactChildrenReached: number;
  impactPartnersVolunteers: number;
  logoUrl: string;
  heroImageUrl: string;
  aboutImageUrl: string;
  teamPhoto1: string;
  teamPhoto2: string;
  teamPhoto3: string;
  teamPhoto4: string;
}

export const DEFAULT_ORGANIZATION_CONFIG: OrganizationConfig = {
  name: 'Silver Health Awareness Initiative',
  shortName: 'Silver Health',
  tagline: 'Promoting Wellness. Empowering Communities.',
  domain: 'silverhealthawareness.com',
  phone: '+234 808 978 9457',
  whatsappNumber: '2348089789457',
  email: 'info@silverhealthawareness.com',
  website: 'www.silverhealthawareness.com',
  address: 'Ibadan',
  workingHours: 'Monday – Friday: 8:30 AM – 5:00 PM WAT | Saturday Outreach: By Schedule',
  facebookUrl: 'https://facebook.com/silverhealthawareness',
  instagramUrl: 'https://instagram.com/silverhealthawareness',
  twitterUrl: 'https://x.com/silverhealthng',
  linkedinUrl: 'https://linkedin.com/company/silver-health-awareness-initiative',
  impactMembersReached: 12500,
  impactScreenings: 4800,
  impactChildrenReached: 3600,
  impactPartnersVolunteers: 185,
  logoUrl: '/assets/aistudio/Silver_Health_Official_Logo_9a337ad7.png',
  heroImageUrl: '/src/assets/images/hero_community_children_1796078646405.jpg',
  aboutImageUrl: '/src/assets/images/gallery_community_outreach_1796078648641.jpg',
  teamPhoto1: '',
  teamPhoto2: '',
  teamPhoto3: '',
  teamPhoto4: '',
};

export const GALLERY_CATEGORIES = [
  'Health Screenings',
  'School & Nutrition Programs',
  'Community Outreach',
  'Events & Partnerships',
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export const BLOG_CATEGORIES = [
  'Preventive Health',
  'Nutrition',
  'Early Detection',
  'Community Stories',
  'Events & Outreach',
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export const CONTACT_SUBJECTS = [
  'General Enquiry',
  'Volunteer',
  'Partnership',
  'Donation',
  'Media',
] as const;

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  initials: string;
  accentBg: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'team-1',
    name: 'Dr. Amaka Okafor',
    role: 'Founder & Executive Director',
    bio: 'Public health physician dedicated to preventive education, rural screening campaigns, and equitable primary care across Nigeria.',
    initials: 'AO',
    accentBg: 'bg-[#1F2A5C]',
  },
  {
    id: 'team-2',
    name: 'Tunde Adeyemi',
    role: 'Director of Community Programs',
    bio: 'Coordinates outreach logistics, school wellness partnerships, and volunteer medical teams in urban and rural communities.',
    initials: 'TA',
    accentBg: 'bg-[#6DBE45]',
  },
  {
    id: 'team-3',
    name: 'Zainab Bello, RN',
    role: 'Lead Preventive Screening Nurse',
    bio: 'Leads blood pressure, blood sugar, and maternal health screening clinics with warm, jargon-free follow-up guidance.',
    initials: 'ZB',
    accentBg: 'bg-[#E8923A]',
  },
  {
    id: 'team-4',
    name: 'Chidi Nwosu',
    role: 'School Nutrition & Youth Coordinator',
    bio: 'Designs practical nutrition workshops for parents, teachers, and primary school students using affordable local foods.',
    initials: 'CN',
    accentBg: 'bg-[#2B3B7E]',
  },
];

export const PARTNER_PLACEHOLDERS = [
  { name: 'Community Health Network NG', sector: 'Public Health Partner' },
  { name: 'Lagos Schools Wellness Alliance', sector: 'Education Partner' },
  { name: 'Nourish Future Foundation', sector: 'Nutrition Sponsor' },
  { name: 'CareBridge Diagnostics', sector: 'Screening Support' },
  { name: 'GreenLeaf Pharmacies', sector: 'Medical Supplies' },
];

export const CONTACT_FAQS = [
  {
    question: 'How can I volunteer?',
    answer:
      'Both medical professionals (doctors, nurses, pharmacists, nutritionists) and non-medical community supporters are welcome. Select "Volunteer" in the contact form above, share your skills and availability, and our coordinator will contact you before our next outreach.',
  },
  {
    question: 'How can my organisation partner with you?',
    answer:
      'We collaborate with schools, corporate CSR teams, faith-based groups, local clinics, and NGOs to host joint health screenings, nutrition workshops, and wellness kit distributions. Choose "Partnership" in the form or email info@silverhealthawareness.com to start a conversation.',
  },
  {
    question: 'Are your programs free?',
    answer:
      'Yes. All community health education sessions, school nutrition talks, and preventive screenings organized by Silver Health Awareness Initiative are provided completely free of charge to community members thanks to our volunteers, partners, and donors.',
  },
];
