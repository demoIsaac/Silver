import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useData } from '../context/DataContext';
import { usePageSEO } from '../lib/seo';

export function PrivacyPolicyPage() {
  const { settings } = useData();

  usePageSEO({
    title: 'Privacy Policy',
    description:
      'Read how Silver Health Awareness Initiative collects, protects, and respects your personal information on silverhealthawareness.com.',
  });

  return (
    <div>
      <section className="bg-[#1F2A5C] text-white py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-white/75 mb-4">
            <Link to="/" className="hover:text-[#E8923A] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-white font-medium">Privacy Policy</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">Privacy Policy</h1>
          <p className="mt-2 text-sm text-white/80">Last updated: November 2026</p>
        </div>
      </section>

      <section className="py-14 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 article-prose">
          <p>
            Silver Health Awareness Initiative (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or
            &ldquo;us&rdquo;) respects your privacy and is committed to protecting the personal
            information you share with us in accordance with the Nigeria Data Protection Act (NDPA)
            and applicable privacy best practices.
          </p>

          <h2>1. Information We Collect</h2>
          <p>We only collect personal information that you voluntarily provide when you:</p>
          <ul>
            <li>Submit an enquiry, volunteer registration, or partnership request via our Contact form (full name, email address, optional phone number, and message).</li>
            <li>Subscribe to our health awareness newsletter (email address).</li>
          </ul>

          <h2>2. How We Use Your Information</h2>
          <ul>
            <li>To respond to your questions, volunteer applications, partnership proposals, or donation enquiries.</li>
            <li>To send community health articles and outreach announcements if you subscribed to our newsletter.</li>
            <li>To protect our website forms against automated spam and abuse.</li>
          </ul>
          <p>
            We never sell, rent, or trade your personal information to third parties for commercial
            marketing.
          </p>

          <h2>3. Community Outreach Photography</h2>
          <p>
            Photographs shared in our &ldquo;Moments of Impact&rdquo; gallery document our public
            health outreach activities. If you or a family member appear in any photograph and would
            like it removed, please contact us and our team will take it down promptly.
          </p>

          <h2>4. Data Security &amp; Retention</h2>
          <p>
            Contact form submissions and newsletter subscriptions are stored securely with strict
            role-based access controls so only authorized Silver Health Awareness Initiative
            administrators can review them. We keep contact records only as long as necessary to
            follow up on your enquiry or fulfil legal obligations.
          </p>

          <h2>5. Your Rights &amp; Contact Details</h2>
          <p>
            You may request access to, correction of, or deletion of your personal data at any time
            by contacting us:
          </p>
          <ul>
            <li>
              <strong>Email:</strong>{' '}
              <a href={`mailto:${settings.email}`}>{settings.email}</a>
            </li>
            <li>
              <strong>Phone / WhatsApp:</strong> {settings.phone}
            </li>
            <li>
              <strong>Website:</strong> {settings.website}
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
