import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Globe,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import {
  CONTACT_FAQS,
  CONTACT_SUBJECTS,
  type ContactSubject,
} from '../config/organization';
import { useData } from '../context/DataContext';
import { usePageSEO } from '../lib/seo';

export function ContactPage() {
  const { settings, submitContactMessage } = useData();
  const [searchParams] = useSearchParams();

  usePageSEO({
    title: 'Contact Us',
    description:
      'Connect with Silver Health Awareness Initiative to volunteer, partner, donate, or request community health outreach programs across Nigeria.',
  });

  const requestedSubject = searchParams.get('subject');
  const initialSubject: ContactSubject = CONTACT_SUBJECTS.includes(
    requestedSubject as ContactSubject
  )
    ? (requestedSubject as ContactSubject)
    : 'General Enquiry';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState<ContactSubject>(initialSubject);
  const [message, setMessage] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    if (requestedSubject && CONTACT_SUBJECTS.includes(requestedSubject as ContactSubject)) {
      setSubject(requestedSubject as ContactSubject);
    }
  }, [requestedSubject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setErrorMessage('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (trimmedMessage.length < 10) {
      setErrorMessage('Please tell us a bit more in your message (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        name: trimmedName,
        email: trimmedEmail,
        phone: phone.trim(),
        subject,
        message: trimmedMessage,
        websiteHoneypot,
      });
      setSuccessMessage(
        'Thank you for reaching out! Your message has been received and our team will respond as soon as possible.'
      );
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setWebsiteHoneypot('');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'We could not send your message right now. Please try again or reach us via WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const cleanPhoneHref = `tel:${settings.phone.replace(/[^+\d]/g, '')}`;
  const cleanedAddress = settings.address.replace(/\(Editable.*?\)/gi, '').trim() || 'Ibadan';
  const mapQuery = encodeURIComponent(
    cleanedAddress.toLowerCase() === 'ibadan' ? 'Ibadan, Oyo State, Nigeria' : cleanedAddress
  );

  return (
    <div>
      {/* Page Banner */}
      <section className="bg-[#1F2A5C] text-white py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-white/75 mb-4">
            <Link to="/" className="hover:text-[#E8923A] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-white font-medium">Contact Us</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
            Let&apos;s Connect
          </h1>
          <p className="mt-4 text-base sm:text-lg text-white/85 max-w-2xl leading-relaxed">
            Have a question, want to volunteer, or interested in partnering with us? Reach out and
            our team will respond as soon as possible.
          </p>
        </div>
      </section>

      {/* Contact Info Cards */}
      <section className="py-12 bg-[#FFF8F0] border-b border-[#E8923A]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <a
            href={cleanPhoneHref}
            className="bg-white rounded-2xl p-5 border border-slate-200/80 hover:border-[#E8923A] transition-colors"
          >
            <Phone className="w-5 h-5 text-[#E8923A] mb-3" aria-hidden="true" />
            <h2 className="text-xs font-semibold text-slate-500">Phone</h2>
            <p className="mt-1 text-sm font-bold text-[#1F2A5C]">{settings.phone}</p>
          </a>

          <a
            href={`mailto:${settings.email}`}
            className="bg-white rounded-2xl p-5 border border-slate-200/80 hover:border-[#E8923A] transition-colors"
          >
            <Mail className="w-5 h-5 text-[#E8923A] mb-3" aria-hidden="true" />
            <h2 className="text-xs font-semibold text-slate-500">Email</h2>
            <p className="mt-1 text-sm font-bold text-[#1F2A5C] break-all">{settings.email}</p>
          </a>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80">
            <Globe className="w-5 h-5 text-[#6DBE45] mb-3" aria-hidden="true" />
            <h2 className="text-xs font-semibold text-slate-500">Website</h2>
            <p className="mt-1 text-sm font-bold text-[#1F2A5C] break-all">{settings.website}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80">
            <MapPin className="w-5 h-5 text-[#6DBE45] mb-3" aria-hidden="true" />
            <h2 className="text-xs font-semibold text-slate-500">Address</h2>
            <p className="mt-1 text-xs font-medium text-[#1F2A5C] leading-relaxed">
              {settings.address}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80">
            <Clock className="w-5 h-5 text-[#1F2A5C] mb-3" aria-hidden="true" />
            <h2 className="text-xs font-semibold text-slate-500">Working Hours</h2>
            <p className="mt-1 text-xs font-medium text-[#1F2A5C] leading-relaxed">
              {settings.workingHours}
            </p>
          </div>
        </div>
      </section>

      {/* Form + Map Section */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Contact Form */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl p-6 sm:p-10 border border-slate-200">
              <h2 className="text-2xl font-bold text-[#1F2A5C] mb-2">Send Us a Message</h2>
              <p className="text-sm text-slate-600 mb-7">
                Fill out the form below and a member of our team will get back to you promptly.
              </p>

              {successMessage && (
                <div
                  role="status"
                  className="mb-6 p-4 rounded-xl bg-[#EEF7E9] border border-[#6DBE45]/40 text-[#2E5E18] flex items-start gap-3 text-sm"
                >
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#4E962C]" />
                  <span>{successMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
                >
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {/* Honeypot anti-spam field */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="contact-website-hp">Website</label>
                  <input
                    id="contact-website-hp"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteHoneypot}
                    onChange={(e) => setWebsiteHoneypot(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-semibold text-[#1F2A5C] mb-1.5"
                    >
                      Full Name <span className="text-[#E8923A]">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Chidinma Eze"
                      className="w-full px-4 py-3 rounded-lg border border-slate-300 text-sm text-[#1F2A5C] focus:border-[#E8923A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-semibold text-[#1F2A5C] mb-1.5"
                    >
                      Email Address <span className="text-[#E8923A]">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-4 py-3 rounded-lg border border-slate-300 text-sm text-[#1F2A5C] focus:border-[#E8923A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-semibold text-[#1F2A5C] mb-1.5"
                    >
                      Phone Number <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      maxLength={40}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full px-4 py-3 rounded-lg border border-slate-300 text-sm text-[#1F2A5C] focus:border-[#E8923A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-sm font-semibold text-[#1F2A5C] mb-1.5"
                    >
                      Subject <span className="text-[#E8923A]">*</span>
                    </label>
                    <select
                      id="contact-subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value as ContactSubject)}
                      className="w-full px-4 py-3 rounded-lg border border-slate-300 text-sm text-[#1F2A5C] bg-white focus:border-[#E8923A] focus:outline-none"
                    >
                      {CONTACT_SUBJECTS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-semibold text-[#1F2A5C] mb-1.5"
                  >
                    Message <span className="text-[#E8923A]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={5}
                    maxLength={4000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share how you would like to connect, volunteer, partner, or ask a question..."
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 text-sm text-[#1F2A5C] focus:border-[#E8923A] focus:outline-none resize-y"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] disabled:opacity-60 text-white font-semibold text-sm sm:text-base transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  {submitting ? 'Sending Message...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>

          {/* Map & Socials */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-[#FFF8F0]">
              <iframe
                title="Silver Health Awareness Initiative Location Map"
                src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-72 border-0"
              />
              <div className="p-5 bg-white border-t border-slate-200">
                <h3 className="text-sm font-bold text-[#1F2A5C]">Office &amp; Outreach Hub</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{settings.address}</p>
              </div>
            </div>

            <div className="rounded-2xl p-6 bg-[#FFF8F0] border border-[#E8923A]/20">
              <h3 className="text-base font-bold text-[#1F2A5C] mb-2">Connect on Social Media</h3>
              <p className="text-sm text-slate-600 mb-4">
                Follow our upcoming free screenings, school nutrition days, and wellness tips.
              </p>
              <div className="flex flex-wrap gap-3 text-sm font-semibold">
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-[#1F2A5C] hover:border-[#E8923A] transition-colors"
                >
                  Facebook
                </a>
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-[#1F2A5C] hover:border-[#E8923A] transition-colors"
                >
                  Instagram
                </a>
                <a
                  href={settings.twitterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-[#1F2A5C] hover:border-[#E8923A] transition-colors"
                >
                  X (Twitter)
                </a>
                <a
                  href={settings.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-[#1F2A5C] hover:border-[#E8923A] transition-colors"
                >
                  LinkedIn
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="py-16 sm:py-20 bg-[#FFF8F0]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <p className="text-sm font-semibold text-[#6DBE45] mb-2">Common Questions</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2A5C]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {CONTACT_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={faq.question}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[#FFF8F0]/50 transition-colors"
                  >
                    <span className="font-semibold text-[#1F2A5C] text-base">{faq.question}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#E8923A] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
