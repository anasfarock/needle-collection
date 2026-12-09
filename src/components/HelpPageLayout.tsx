import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export const HELP_LINKS = [
  { label: 'Size Guide', path: '/size-guide' },
  { label: 'Shipping & Returns', path: '/shipping-returns' },
  { label: 'Track Order', path: '/track-order' },
  { label: 'FAQs', path: '/faqs' },
  { label: 'Contact Us', path: '/contact-us' },
] as const;

interface HelpPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function HelpPageLayout({ eyebrow, title, subtitle, children }: HelpPageLayoutProps) {
  const location = useLocation();

  return (
    <div className="pt-24 lg:pt-32">
      {/* Editorial Header Band */}
      <div className="bg-parchment border-b border-hairline">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-16 pt-6 pb-10 lg:pb-14">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-8">
            <ol className="flex flex-wrap items-center gap-2 text-xs text-stone">
              <li>
                <Link to="/" className="hover:text-oxblood transition-colors py-1 inline-flex items-center min-h-[28px]">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight size={10} />
              </li>
              <li>
                <span className="text-stone">Help</span>
              </li>
              <li aria-hidden="true">
                <ChevronRight size={10} />
              </li>
              <li aria-current="page" className="text-ink font-medium">
                {title}
              </li>
            </ol>
          </nav>

          <p className="text-[11px] uppercase tracking-[0.22em] text-brass mb-3">{eyebrow}</p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl text-ink leading-[0.95] mb-4 nc-balance">
            {title}
          </h1>
          <p className="text-stone text-base lg:text-lg max-w-2xl leading-relaxed nc-pretty">
            {subtitle}
          </p>

          {/* Help Section Quick Switcher */}
          <nav aria-label="Help Center" className="mt-8 pt-6 border-t border-hairline">
            <ul className="flex flex-wrap items-center gap-2 sm:gap-3">
              {HELP_LINKS.map(item => {
                const isActive = location.pathname === item.path;
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      aria-current={isActive ? 'page' : undefined}
                      className={`inline-flex items-center min-h-[44px] px-4 py-2 text-[11px] uppercase tracking-[0.16em] font-medium border transition-colors ${
                        isActive
                          ? 'bg-oxblood text-ivory border-oxblood'
                          : 'bg-ivory/70 text-ink border-hairline hover:border-oxblood hover:text-oxblood'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>

      {/* Main Page Body */}
      <div className="max-w-[1440px] mx-auto px-6 lg:px-16 py-12 lg:py-20">
        {children}
      </div>
    </div>
  );
}
