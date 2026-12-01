# Silver Health Awareness Initiative Website

Official web platform for **Silver Health Awareness Initiative** (`www.silverhealthawareness.com`), a Nigerian health non-profit promoting wellness through preventive health education, early detection screenings, school nutrition programmes, and community outreach.

## Features

- **Public Pages**: Homepage (`/`), About Us (`/about`), Moments of Impact Gallery (`/gallery`), Health Insights & Stories Blog (`/blog` & `/blog/:slug`), Contact Us (`/contact`), Privacy Policy (`/privacy`), and Custom 404 Page.
- **Protected Staff Admin Dashboard (`/admin`)**:
  - Overview dashboard with live counts of posts, gallery photos, unread enquiries, and newsletter subscribers.
  - Rich-text Blog Post manager (headings, lists, quotes, links, inline image upload, YouTube embeds, live preview, Draft / Publish / Schedule, SEO meta tags).
  - Multi-photo Gallery manager with drag-and-drop, automatic client-side compression & thumbnail generation, progress bars, featured homepage toggling, and reordering.
  - Contact Messages inbox with Read/Unread tracking and deletion.
  - Live Organization Settings editor (contact details, office address, working hours, social media links, and homepage impact numbers).
- **Performance & Accessibility**: Mobile-first responsive layout (360px–1920px), lazy-loaded compressed WebP/JPEG imagery, WCAG AA contrast, semantic HTML, keyboard lightbox navigation, and floating WhatsApp chat (`+234 808 978 9457`).
- **SEO**: Dynamic per-page titles, meta descriptions, OpenGraph & Twitter cards, `Organization` and `Article` JSON-LD schema, `/robots.txt`, and `/sitemap.xml`.

## Folder Structure

```text
├── server.ts                   # Express backend (contact rate-limiting/Resend, verified image uploads, SEO routes)
├── firestore.rules             # Hardened Firestore security rules (RBAC & schema validation)
├── firebase-blueprint.json     # Firestore entity & collection blueprint
├── supabase/
│   └── schema.sql              # Complete PostgreSQL schema + RLS policies for Supabase deployments
├── src/
│   ├── config/organization.ts  # Central editable config for contact details, team, partners & FAQs
│   ├── context/DataContext.tsx # Firebase Auth & Firestore data provider
│   ├── lib/                    # Firebase SDK, DOMPurify sanitizer, image compressor, SEO hook, seed data
│   ├── components/             # Layout, BrandLogo, SafeImage, RichTextEditor, AnimatedCounter, ErrorBoundary
│   └── pages/                  # Home, About, Gallery, BlogList, BlogPost, Contact, Privacy, 404, Admin
├── ADMIN_GUIDE.md              # Step-by-step staff guide for non-technical editors
└── .env.example                # Environment variable template
```

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in any optional keys:
   - `APP_URL`: Production URL (e.g. `https://www.silverhealthawareness.com`)
   - `RESEND_API_KEY`: Optional Resend API key for sending email notifications to `info@silverhealthawareness.com` and auto-replies to visitors
   - `EMAIL_FROM` & `CONTACT_RECIPIENT_EMAIL`: Sender and inbox email addresses
   - `VITE_TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET_KEY`: Optional Cloudflare Turnstile spam protection
3. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Database & Admin Account Setup

### In AI Studio (Firebase Firestore & Auth — Pre-Configured)
- Firebase Auth and Firestore are already provisioned via `firebase-applet-config.json` with hardened `firestore.rules` deployed.
- Visit `/admin` and click **Sign in with Google Admin Account** using the organization admin email (`preciousoghene2002@gmail.com`).
- To enable Email/Password login in addition to Google Sign-In, open the Firebase Console → **Authentication → Sign-in method**, enable **Email/Password**, and create a staff account, then add its UID under the `/admins/{uid}` Firestore collection.

### Deploying with Supabase (PostgreSQL + Storage)
1. Create a Supabase project and open the **SQL Editor**.
2. Paste and execute `/supabase/schema.sql` to create `admin_users`, `posts`, `gallery`, `messages`, `settings`, RLS policies, and the `media` storage bucket.
3. Create your admin user in **Supabase Auth → Users**, then insert their UUID into `public.admin_users`:
   ```sql
   insert into public.admin_users (user_id, email)
   values ('<YOUR_USER_UUID>', 'info@silverhealthawareness.com');
   ```

## Deploying to Vercel & Connecting `silverhealthawareness.com`

1. Push the repository to GitHub and import it into **Vercel**.
2. Add your environment variables from `.env.example` in **Vercel → Project Settings → Environment Variables**.
3. Deploy and verify the production build (`npm run build`).
4. In **Vercel → Project Settings → Domains**, add both `silverhealthawareness.com` and `www.silverhealthawareness.com`.
5. Update your domain registrar DNS records:
   - **A Record** (`@`): `76.76.21.21`
   - **CNAME Record** (`www`): `cname.vercel-dns.com`
6. Wait for SSL verification (usually 5–15 minutes) and confirm HTTPS redirects are active.
