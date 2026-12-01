import type { BlogPost, GalleryItem } from '../types/content';

export const HERO_IMAGE_URL = '/src/assets/images/hero_community_children_1796078646405.jpg';

export const SEED_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'seed-gallery-1',
    imageUrl: '/src/assets/images/gallery_health_screening_1796078646445.jpg',
    thumbnailUrl: '/src/assets/images/gallery_health_screening_1796078646445.jpg',
    caption: 'Free blood pressure and early detection screening for market women and elders during our weekend community clinic.',
    category: 'Health Screenings',
    location: 'Ikeja Community Square, Lagos',
    eventDate: '2026-09-18',
    featured: true,
    sortOrder: 1,
    published: true,
    isSeeded: true,
  },
  {
    id: 'seed-gallery-2',
    imageUrl: '/src/assets/images/gallery_school_nutrition_1796078646665.jpg',
    thumbnailUrl: '/src/assets/images/gallery_school_nutrition_1796078646665.jpg',
    caption: 'Primary school pupils learning how affordable fruits, leafy greens, and local grains build strong, healthy bodies.',
    category: 'School & Nutrition Programs',
    location: 'St. Jude Primary School, Surulere',
    eventDate: '2026-10-04',
    featured: true,
    sortOrder: 2,
    published: true,
    isSeeded: true,
  },
  {
    id: 'seed-gallery-3',
    imageUrl: '/src/assets/images/gallery_community_outreach_1796078648641.jpg',
    thumbnailUrl: '/src/assets/images/gallery_community_outreach_1796078648641.jpg',
    caption: 'Our outreach volunteers sharing practical maternal wellness guides and preventive health checklists with young mothers.',
    category: 'Community Outreach',
    location: 'Ogun Rural Health Outreach',
    eventDate: '2026-10-19',
    featured: true,
    sortOrder: 3,
    published: true,
    isSeeded: true,
  },
  {
    id: 'seed-gallery-4',
    imageUrl: '/src/assets/images/gallery_partnership_event_1796078650515.jpg',
    thumbnailUrl: '/src/assets/images/gallery_partnership_event_1796078650515.jpg',
    caption: 'Partner clinics, community leaders, and volunteers assembling first-aid kits and educational pamphlets for local families.',
    category: 'Events & Partnerships',
    location: 'Abuja Community Wellness Forum',
    eventDate: '2026-11-02',
    featured: true,
    sortOrder: 4,
    published: true,
    isSeeded: true,
  },
  {
    id: 'seed-gallery-5',
    imageUrl: '/src/assets/images/hero_community_children_1796078646405.jpg',
    thumbnailUrl: '/src/assets/images/hero_community_children_1796078646405.jpg',
    caption: 'Interactive morning hygiene and wellness talk with enthusiastic students during our Healthy Schools Week.',
    category: 'School & Nutrition Programs',
    location: 'Ibadan Community Primary School',
    eventDate: '2026-11-10',
    featured: true,
    sortOrder: 5,
    published: true,
    isSeeded: true,
  },
  {
    id: 'seed-gallery-6',
    imageUrl: '/src/assets/images/blog_early_detection_1796078649539.jpg',
    thumbnailUrl: '/src/assets/images/blog_early_detection_1796078649539.jpg',
    caption: 'One-on-one preventive care consultation helping young families understand routine screening schedules.',
    category: 'Health Screenings',
    location: 'Lagos Wellness Partner Clinic',
    eventDate: '2026-11-16',
    featured: true,
    sortOrder: 6,
    published: true,
    isSeeded: true,
  },
];

export const SEED_BLOG_POSTS: BlogPost[] = [
  {
    id: 'seed-post-1',
    title: 'Why Early Detection Saves Lives',
    slug: 'why-early-detection-saves-lives',
    excerpt:
      'Many serious health conditions develop quietly without early warning signs. Learn how simple, routine health checks protect you and your loved ones.',
    content: `
      <p>Across Nigeria, too many families only visit a clinic when symptoms have already become severe. Yet some of the most common health challenges—including high blood pressure, diabetes, and certain cancers—often begin quietly, with little or no pain in their early stages.</p>
      <h2>What Early Detection Really Means</h2>
      <p>Early detection simply means checking your health regularly, even when you feel completely fine. A ten-minute check at a community screening or primary health centre can reveal small changes long before they become emergencies.</p>
      <blockquote>"Good health begins with knowledge. Knowing your numbers today gives you the power to make simple choices that protect your tomorrow."</blockquote>
      <h2>Three Simple Ways Early Checks Help Families</h2>
      <ul>
        <li><strong>Simpler, more affordable care:</strong> Addressing elevated blood sugar or blood pressure early often starts with everyday nutrition, walking, and gentle follow-up rather than costly hospital stays.</li>
        <li><strong>Better long-term outcomes:</strong> Early intervention gives healthcare workers the widest range of safe, effective options to keep you strong and active.</li>
        <li><strong>Peace of mind for loved ones:</strong> Regular check-ups help parents, breadwinners, and elders stay healthy for the people who depend on them.</li>
      </ul>
      <h3>How Often Should You Check?</h3>
      <p>Adults should aim to check their blood pressure at least twice a year, and ask a nurse or doctor about blood sugar, eye, and age-appropriate screenings once a year. If a close relative has hypertension or diabetes, checking a little more often is even wiser.</p>
      <p>At Silver Health Awareness Initiative, our free community screening days bring friendly health workers directly to neighbourhoods, markets, and schools. Join our next outreach or invite our team to your community.</p>
    `,
    featuredImage: '/src/assets/images/blog_early_detection_1796078649539.jpg',
    category: 'Early Detection',
    tags: ['Early Detection', 'Preventive Health', 'Screenings'],
    author: 'Dr. Amaka Okafor',
    authorRole: 'Founder & Public Health Physician',
    status: 'published',
    featured: true,
    metaTitle: 'Why Early Detection Saves Lives | Silver Health Awareness Initiative',
    metaDescription:
      'Discover why simple routine screenings for blood pressure, blood sugar, and general wellness save lives and reduce healthcare costs for Nigerian families.',
    publishedAt: '2026-11-18T09:00:00.000Z',
    isSeeded: true,
  },
  {
    id: 'seed-post-2',
    title: 'Understanding Blood Pressure: Know Your Numbers',
    slug: 'understanding-blood-pressure-know-your-numbers',
    excerpt:
      'A clear, everyday guide to reading your blood pressure numbers without medical jargon—and practical habits that keep your heart steady and strong.',
    content: `
      <p>When a nurse wraps a cuff around your arm and reads out two numbers like "120 over 80", what do those numbers actually tell you? Understanding them takes just two minutes and can protect your heart for life.</p>
      <h2>What the Two Numbers Mean</h2>
      <p>Blood pressure measures how gently or forcefully blood pushes against the walls of your blood vessels as your heart beats:</p>
      <ul>
        <li><strong>The top number (Systolic):</strong> The pressure when your heart squeezes to pump blood out to your body.</li>
        <li><strong>The bottom number (Diastolic):</strong> The pressure when your heart relaxes between beats to refill.</li>
      </ul>
      <h2>Reading Your Result Clearly</h2>
      <ul>
        <li><strong>Healthy range:</strong> Below 120 / 80 mmHg. Keep up your balanced meals, regular movement, and yearly checks.</li>
        <li><strong>Slightly raised:</strong> 120–139 top number or 80–89 bottom number. A helpful nudge to reduce extra salt, manage stress, and recheck soon.</li>
        <li><strong>High blood pressure:</strong> 140 / 90 mmHg or higher on repeated checks. Speak with a qualified health worker for personalised guidance and follow-up.</li>
      </ul>
      <blockquote>"You cannot feel high blood pressure in most cases. A quick, painless check is the only reliable way to know where you stand."</blockquote>
      <h2>Everyday Nigerian Habits for a Healthier Heart</h2>
      <p>Small daily adjustments add up quickly: flavour soups with fresh ginger, garlic, locust beans (iru), and herbs so you need less table salt and seasoning cubes; take a brisk 25-minute walk most days of the week; drink plenty of clean water; and prioritise restful sleep.</p>
    `,
    featuredImage: '/src/assets/images/gallery_health_screening_1796078646445.jpg',
    category: 'Preventive Health',
    tags: ['Blood Pressure', 'Heart Health', 'Wellness'],
    author: 'Zainab Bello, RN',
    authorRole: 'Lead Preventive Screening Nurse',
    status: 'published',
    featured: false,
    metaTitle: 'Understanding Blood Pressure: Know Your Numbers | Silver Health',
    metaDescription:
      'Learn what systolic and diastolic blood pressure numbers mean in plain language and discover practical heart-healthy habits for everyday life.',
    publishedAt: '2026-11-08T10:30:00.000Z',
    isSeeded: true,
  },
  {
    id: 'seed-post-3',
    title: 'Nutrition for Children: Building Healthy Habits Early',
    slug: 'nutrition-for-children-building-healthy-habits-early',
    excerpt:
      'Growing children need colourful, nourishing local foods to focus in school and stay resilient. Here is how parents and schools can make balanced eating joyful.',
    content: `
      <p>What children eat during their primary and secondary school years shapes how well they concentrate in class, how strongly their bodies fight everyday infections, and the food choices they carry into adulthood.</p>
      <h2>Building a Balanced Local Plate</h2>
      <p>Good childhood nutrition does not require expensive imported snacks. Nigerian markets are rich in affordable, nutrient-dense ingredients:</p>
      <ul>
        <li><strong>Energy for play and study:</strong> Whole grains, brown rice, yam, sweet potatoes, oats, and plantain.</li>
        <li><strong>Body-building foods:</strong> Beans, moi-moi, eggs, fish, groundnuts, and lean poultry.</li>
        <li><strong>Protective fruits & leafy greens:</strong> Oranges, pawpaw, watermelon, bananas, ugu, spinach, and carrots.</li>
      </ul>
      <blockquote>"When children learn why colourful fruits and vegetables make them stronger, healthy eating becomes a habit they choose with pride."</blockquote>
      <h2>Smart School Lunchbox Tips</h2>
      <p>Swap sugary fizzy drinks and biscuits for clean drinking water, sliced seasonal fruit, roasted groundnuts, or boiled eggs alongside their main meal. Invite children to help pick fresh produce at the market—kids love eating foods they helped choose!</p>
      <p>Our School &amp; Nutrition Programs partner with teachers and PTAs to run engaging classroom sessions so healthy habits take root both at school and at home.</p>
    `,
    featuredImage: '/src/assets/images/gallery_school_nutrition_1796078646665.jpg',
    category: 'Nutrition',
    tags: ['Child Nutrition', 'Schools', 'Healthy Eating'],
    author: 'Chidi Nwosu',
    authorRole: 'School Nutrition & Youth Coordinator',
    status: 'published',
    featured: false,
    metaTitle: 'Nutrition for Children: Building Healthy Habits Early | Silver Health',
    metaDescription:
      'Practical tips for Nigerian parents and schools to build lifelong healthy eating habits using affordable, nutritious local foods.',
    publishedAt: '2026-10-27T08:00:00.000Z',
    isSeeded: true,
  },
];
