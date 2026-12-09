import { useState, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { HelpPageLayout } from '../components/HelpPageLayout';
import { useStore, FaqItem, getWhatsAppUrl } from '../data/store';
import { Search, MessageCircle, ArrowRight } from 'lucide-react';

export function FaqsPage() {
  const { siteContent } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [allExpanded, setAllExpanded] = useState(false);
  const accordionRootRef = useRef<HTMLDivElement>(null);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const groupedFaqs = useMemo(() => {
    const groupMap = new Map<string, FaqItem[]>();
    for (const item of siteContent.faqs) {
      const cat = item.category?.trim() || 'General';
      if (!groupMap.has(cat)) groupMap.set(cat, []);
      groupMap.get(cat)!.push(item);
    }
    return Array.from(groupMap.entries()).map(([category, items]) => ({
      id: category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'general',
      title: category,
      items,
    }));
  }, [siteContent.faqs]);

  const visibleGroups = groupedFaqs
    .filter(group => selectedGroup === 'all' || group.id === selectedGroup)
    .map(group => ({
      ...group,
      items: group.items.filter(
        item =>
          !normalizedSearch ||
          item.question.toLowerCase().includes(normalizedSearch) ||
          item.answer.toLowerCase().includes(normalizedSearch)
      ),
    }))
    .filter(group => group.items.length > 0);

  const handleToggleAll = () => {
    const nextState = !allExpanded;
    setAllExpanded(nextState);
    if (accordionRootRef.current) {
      const detailsElements = accordionRootRef.current.querySelectorAll('details');
      detailsElements.forEach(el => {
        el.open = nextState;
      });
    }
  };

  const syncExpandedState = () => {
    if (!accordionRootRef.current) return;
    const detailsElements = Array.from(accordionRootRef.current.querySelectorAll('details'));
    if (detailsElements.length > 0) {
      setAllExpanded(detailsElements.every(el => el.open));
    }
  };

  return (
    <HelpPageLayout
      eyebrow="Client Concierge"
      title="Frequently Asked Questions"
      subtitle="Clear answers on menswear sizing, fabrics, Cash on Delivery, nationwide transit timelines, and our 7-day exchange guarantee."
    >
      {/* Search + Filters + Expand/Collapse Toolbar */}
      <div className="mb-12 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <search className="w-full md:max-w-md">
            <label htmlFor="faq-search" className="block text-[11px] uppercase tracking-[0.16em] text-stone mb-2">
              Search Help Topics
            </label>
            <div className="relative flex items-center border border-hairline bg-ivory focus-within:border-oxblood transition-colors">
              <Search size={16} className="ml-3.5 text-stone shrink-0" aria-hidden="true" />
              <input
                id="faq-search"
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search sizing, COD, shipping, returns..."
                autoCorrect="off"
                spellCheck={false}
                className="nc-input w-full bg-transparent px-3 py-2.5 text-sm outline-none"
              />
            </div>
          </search>

          {visibleGroups.length > 0 && (
            <button
              type="button"
              aria-expanded={allExpanded}
              onClick={handleToggleAll}
              className="min-h-[44px] px-5 py-2.5 border border-hairline text-xs uppercase tracking-[0.15em] font-medium text-ink hover:border-oxblood hover:text-oxblood transition-colors self-start md:self-auto"
            >
              {allExpanded ? 'Collapse All' : 'Expand All'}
            </button>
          )}
        </div>

        {/* Group Filter */}
        {groupedFaqs.length > 0 && (
          <div role="group" aria-label="Filter questions by topic" className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={selectedGroup === 'all'}
              onClick={() => setSelectedGroup('all')}
              className={`min-h-[40px] px-4 py-1.5 text-xs uppercase tracking-[0.14em] border transition-colors ${
                selectedGroup === 'all'
                  ? 'bg-ink text-ivory border-ink'
                  : 'border-hairline text-stone hover:border-ink hover:text-ink'
              }`}
            >
              All Topics
            </button>
            {groupedFaqs.map(g => (
              <button
                key={g.id}
                type="button"
                aria-pressed={selectedGroup === g.id}
                onClick={() => setSelectedGroup(g.id)}
                className={`min-h-[40px] px-4 py-1.5 text-xs uppercase tracking-[0.14em] border transition-colors ${
                  selectedGroup === g.id
                    ? 'bg-ink text-ivory border-ink'
                    : 'border-hairline text-stone hover:border-ink hover:text-ink'
                }`}
              >
                {g.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Accordion Groups */}
      <div ref={accordionRootRef} className="space-y-14 mb-20">
        {visibleGroups.length === 0 ? (
          <div className="bg-parchment border border-hairline p-10 text-center">
            <p className="font-display text-2xl text-ink mb-2">No matching questions found</p>
            <p className="text-sm text-stone mb-6">
              Try a different keyword or reach out directly to our tailoring concierge.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedGroup('all');
              }}
              className="min-h-[44px] px-6 py-2.5 bg-oxblood text-ivory text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors"
            >
              Reset Search
            </button>
          </div>
        ) : (
          visibleGroups.map(group => {
            const headingId = `faq-group-${group.id}`;
            return (
              <section key={group.id} className="nc-accordion" aria-labelledby={headingId}>
                <h2 id={headingId} className="font-display text-2xl lg:text-3xl text-ink pb-4 border-b border-ink/20">
                  {group.title}
                </h2>
                <div>
                  {group.items.map(item => (
                    <details key={item.id} onToggle={syncExpandedState}>
                      <summary className="text-base lg:text-lg">{item.question}</summary>
                      <div className="pb-6 pl-6 pr-4 text-sm lg:text-base text-stone leading-relaxed max-w-3xl space-y-3">
                        <p className="nc-pretty">{item.answer}</p>
                        {item.linkLabel && item.linkUrl && (
                          <p>
                            {item.linkUrl.startsWith('/') ? (
                              <Link
                                to={item.linkUrl}
                                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.15em] font-medium text-oxblood hover:underline py-1"
                              >
                                {item.linkLabel} <ArrowRight size={12} aria-hidden="true" />
                              </Link>
                            ) : (
                              <a
                                href={item.linkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.15em] font-medium text-oxblood hover:underline py-1"
                              >
                                {item.linkLabel} <ArrowRight size={12} aria-hidden="true" />
                              </a>
                            )}
                          </p>
                        )}
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>

      {/* Still Need Help */}
      <div className="bg-parchment border border-hairline p-8 lg:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-brass mb-1">Personal Assistance</p>
          <h2 className="font-display text-2xl lg:text-3xl text-ink mb-2">Didn&apos;t Find Your Answer?</h2>
          <p className="text-sm text-stone max-w-xl">
            Our menswear specialists are happy to assist with bespoke fabric inquiries, bulk event orders, or existing parcel updates.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href={getWhatsAppUrl(siteContent.contactInfo.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 bg-oxblood text-ivory px-6 py-3.5 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors min-h-[44px]"
          >
            <MessageCircle size={15} aria-hidden="true" /> Chat on WhatsApp
          </a>
          <Link
            to="/contact-us"
            className="inline-flex items-center justify-center gap-2 border border-ink text-ink px-6 py-3.5 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink hover:text-ivory transition-colors min-h-[44px]"
          >
            Send a Message
          </Link>
        </div>
      </div>
    </HelpPageLayout>
  );
}
