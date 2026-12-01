import { Link } from 'react-router-dom';
import { ArrowLeft, HeartHandshake } from 'lucide-react';
import { usePageSEO } from '../lib/seo';

export function NotFoundPage() {
  usePageSEO({
    title: 'Page Not Found',
    description: 'The page you were looking for could not be found on Silver Health Awareness Initiative.',
  });

  return (
    <section className="py-24 px-4 bg-[#FFF8F0]">
      <div className="max-w-lg mx-auto bg-white rounded-3xl p-10 text-center border border-[#E8923A]/20">
        <div className="w-16 h-16 rounded-full bg-[#FFF8F0] text-[#E8923A] flex items-center justify-center mx-auto mb-5">
          <HeartHandshake className="w-8 h-8" aria-hidden="true" />
        </div>
        <p className="text-sm font-bold text-[#6DBE45] tabular-nums mb-2">Error 404</p>
        <h1 className="text-3xl font-bold text-[#1F2A5C] mb-3">Page Not Found</h1>
        <p className="text-sm text-slate-600 leading-relaxed mb-8">
          We could not find the page you were looking for. It may have moved, or the web address
          might have been typed incorrectly.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white font-semibold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Return Home
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-300 hover:border-[#1F2A5C] text-[#1F2A5C] font-semibold text-sm transition-colors"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  );
}
