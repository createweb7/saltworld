import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

// The button beside a section heading ("See all prices", "All outcomes").
// Full width on phones, where it sits under the heading.
export default function SectionLink({ href, children, className = '' }) {
  return (
    <Link href={href} className={`group inline-flex items-center justify-center gap-2 h-[52px] px-7 w-full sm:w-auto shrink-0 rounded-full bg-cta hover:bg-cta-hover text-white text-[15.5px] font-semibold shadow-lg shadow-cta/25 transition-colors ${className}`}>
      {children} <ArrowRight className="h-[18px] w-[18px] transition-transform group-hover:translate-x-1" />
    </Link>
  );
}
