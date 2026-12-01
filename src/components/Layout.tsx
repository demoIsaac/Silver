import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Clock,
  Globe,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useData } from '../context/DataContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/blog', label: 'Blog' },
  { to: '/contact', label: 'Contact' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { settings } = useData();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname, location.search]);

  const cleanPhoneHref = `tel:${settings.phone.replace(/[^+\d]/g, '')}`;
  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1F2A5C]">
      {/* Skip to content link for keyboard accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-[#1F2A5C] focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Sticky 3-Zone Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#1F2A5C]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[74px] flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Logo & Wordmark */}
          <Link
            to="/"
            aria-label="Silver Health Awareness Initiative Home"
            className="focus-visible:rounded-lg"
          >
            <BrandLogo size="md" variant="default" showWordmark />
          </Link>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-[0.9375rem] font-medium text-[#1F2A5C]/80"
          >
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'text-[#1F2A5C] font-semibold after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-0.5 after:bg-[#E8923A] after:rounded-full'
                      : 'hover:text-[#1F2A5C] hover:underline hover:decoration-[#E8923A] hover:decoration-2 hover:underline-offset-8'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Primary CTA button + mobile menu trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/contact?subject=Volunteer"
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 shadow-xs"
            >
              Get Involved
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#1F2A5C] hover:bg-[#FFF8F0] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <nav
            id="mobile-navigation-drawer"
            aria-label="Mobile Navigation"
            className="md:hidden bg-white border-t border-[#1F2A5C]/10 px-4 pt-3 pb-6 space-y-1 shadow-lg"
          >
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `block px-4 py-3 rounded-lg text-base font-medium transition-colors ${
                    isActive
                      ? 'bg-[#FFF8F0] text-[#1F2A5C] font-semibold'
                      : 'text-[#1F2A5C]/80 hover:bg-[#FFF8F0]/70 hover:text-[#1F2A5C]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-3 px-1">
              <Link
                to="/contact?subject=Volunteer"
                className="flex items-center justify-center w-full py-3 px-5 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white font-semibold text-base transition-colors"
              >
                Get Involved
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1">
        {children}
      </main>

      {/* Global Navy Footer */}
      <footer className="bg-[#1F2A5C] text-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-4">
              <Link to="/" aria-label="Silver Health Awareness Initiative">
                <BrandLogo size="md" variant="light" showWordmark />
              </Link>
              <p className="text-sm text-white/80 leading-relaxed max-w-sm">
                Silver Health Awareness Initiative promotes wellness through health education,
                early detection screenings, nutritional guidance, and caring community support
                across Nigeria.
              </p>
              <div className="flex items-center gap-3 pt-2">
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow us on Facebook"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#E8923A] flex items-center justify-center transition-colors"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V22h3.3z" />
                  </svg>
                </a>
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow us on Instagram"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#E8923A] flex items-center justify-center transition-colors"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.2.4-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4a3.9 3.9 0 0 1-1.4-.9 3.9 3.9 0 0 1-.9-1.4c-.2-.4-.4-1.1-.4-2.2-.1-1.3-.1-1.6-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.2-.4 1.3-.1 1.6-.1 4.9-.1zm0 3.6a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z" />
                  </svg>
                </a>
                <a
                  href={settings.twitterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow us on X"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#E8923A] flex items-center justify-center transition-colors"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a
                  href={settings.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow us on LinkedIn"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#E8923A] flex items-center justify-center transition-colors"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002ZM7 8.48H3V21h4V8.48Zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68Z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div className="lg:col-span-3 space-y-4">
              <h2 className="text-base font-semibold text-white">Quick Links</h2>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li>
                  <Link to="/" className="hover:text-[#E8923A] transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#E8923A] transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/gallery" className="hover:text-[#E8923A] transition-colors">
                    Moments of Impact
                  </Link>
                </li>
                <li>
                  <Link to="/blog" className="hover:text-[#E8923A] transition-colors">
                    Health Insights &amp; Stories
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[#E8923A] transition-colors">
                    Contact &amp; Get Involved
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-[#E8923A] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Details */}
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-base font-semibold text-white">Contact Us</h2>
              <ul className="space-y-3 text-sm text-white/85">
                <li className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#E8923A] mt-0.5 shrink-0" aria-hidden="true" />
                  <a href={cleanPhoneHref} className="hover:text-[#E8923A] transition-colors">
                    {settings.phone}
                  </a>
                </li>
                <li className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#E8923A] mt-0.5 shrink-0" aria-hidden="true" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="hover:text-[#E8923A] transition-colors break-all"
                  >
                    {settings.email}
                  </a>
                </li>
                <li className="flex items-start gap-3">
                  <Globe className="w-4 h-4 text-[#E8923A] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{settings.website}</span>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#6DBE45] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{settings.address}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#6DBE45] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{settings.workingHours}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/75">
            <p>&copy; 2026 Silver Health Awareness Initiative. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <Link to="/privacy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
              <Link to="/contact?subject=Partnership" className="hover:text-white transition-colors">
                Partner With Us
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button (Bottom-Right) */}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Silver Health Awareness Initiative on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 bg-[#25D366] hover:bg-[#1FB858] text-white font-semibold text-sm px-4 py-3 rounded-full shadow-lg hover:shadow-xl transition-transform duration-150 hover:-translate-y-0.5"
      >
        <MessageCircle className="w-5 h-5 fill-current" aria-hidden="true" />
        <span className="hidden sm:inline whitespace-nowrap">Chat on WhatsApp</span>
      </a>
    </div>
  );
}
