import { useState, useId } from 'react';
import { Link } from 'react-router-dom';
import { HelpPageLayout } from '../components/HelpPageLayout';
import { useStore, getWhatsAppUrl } from '../data/store';
import { Ruler, ArrowRight, Info, MessageCircle } from 'lucide-react';

type CategoryKey = 'kurta' | 'waistcoat' | 'sherwani' | 'unstitched';

interface SizeRow {
  size: string;
  valuesInches: (string | number)[];
  notes?: string;
}

interface CategorySpec {
  id: CategoryKey;
  label: string;
  caption: string;
  description: string;
  columns: { key: string; label: string; isNumeric?: boolean }[];
  rows: SizeRow[];
}

const SIZE_SPECS: Record<CategoryKey, CategorySpec> = {
  kurta: {
    id: 'kurta',
    label: 'Kurta & Shalwar Kameez',
    caption: 'Garment measurements for Men Kurtas and Shalwar Kameez suits',
    description:
      'Measurements reflect finished flat-lay garment dimensions tailored with classic Pakistani ease across XS through XL. Chest and Bottom Width (Ghera) are measured straight across when laid flat (not doubled); stay true to size for a balanced everyday drape.',
    columns: [
      { key: 'length', label: 'Length', isNumeric: true },
      { key: 'chest', label: 'Chest', isNumeric: true },
      { key: 'ghera', label: 'Bottom Width (Ghera)', isNumeric: true },
      { key: 'shoulder', label: 'Shoulder (Teera)', isNumeric: true },
      { key: 'sleeve', label: 'Sleeve (Bazzu)', isNumeric: true },
      { key: 'collar', label: 'Collar', isNumeric: true },
      { key: 'shalwarLength', label: 'Shalwar Length', isNumeric: true },
    ],
    rows: [
      { size: 'XS', valuesInches: [38, 21, 22, 16.5, 23, 15, 38] },
      { size: 'S', valuesInches: [39, 22, 23, 16.5, 23.5, 15.5, 39] },
      { size: 'M', valuesInches: [40, 23, 24, 17.5, 24.5, 16.5, 40] },
      { size: 'L', valuesInches: [41, 24.5, 26, 19.5, 25.5, 17.5, 41] },
      { size: 'XL', valuesInches: [42, 26.5, 28, 20.5, 26.5, 18.5, 42] },
    ],
  },
  waistcoat: {
    id: 'waistcoat',
    label: 'Waistcoats & Prince Coats',
    caption: 'Garment measurements for structured Waistcoats and Imperial Prince Coats',
    description:
      'Tailored specifically to layer cleanly over a Needle Collection kurta or kameez without bunching at the armhole or collar.',
    columns: [
      { key: 'chest', label: 'Chest', isNumeric: true },
      { key: 'waist', label: 'Waist', isNumeric: true },
      { key: 'shoulder', label: 'Shoulder', isNumeric: true },
      { key: 'backLength', label: 'Back Length', isNumeric: true },
    ],
    rows: [
      { size: 'S', valuesInches: [40, 38, 17, 27.5] },
      { size: 'M', valuesInches: [42, 40, 17.75, 28.5] },
      { size: 'L', valuesInches: [44, 42, 18.5, 29.5] },
      { size: 'XL', valuesInches: [46, 44, 19.25, 30.5] },
      { size: 'XXL', valuesInches: [48.5, 46.5, 20, 31.25] },
    ],
  },
  sherwani: {
    id: 'sherwani',
    label: 'Sherwani & Formal',
    caption: 'Structured ceremonial measurements for Sherwani and Formal outerwear',
    description:
      'Regal A-line ceremonial silhouettes worn over crisp inner kurtas. Allow approximately 2 inches of ease over your actual measured chest.',
    columns: [
      { key: 'chest', label: 'Chest', isNumeric: true },
      { key: 'shoulder', label: 'Shoulder', isNumeric: true },
      { key: 'sleeve', label: 'Sleeve Length', isNumeric: true },
      { key: 'length', label: 'Sherwani Length', isNumeric: true },
    ],
    rows: [
      { size: 'S', valuesInches: [40.5, 17.75, 24.5, 42.5] },
      { size: 'M', valuesInches: [42.5, 18.5, 25, 43.5] },
      { size: 'L', valuesInches: [44.5, 19.25, 25.5, 44.5] },
      { size: 'XL', valuesInches: [46.5, 20, 26, 45.5] },
      { size: 'XXL', valuesInches: [49, 20.75, 26.5, 46.5] },
    ],
  },
  unstitched: {
    id: 'unstitched',
    label: 'Unstitched Fabric Cuts',
    caption: 'Fabric cutting lengths provided for Unstitched Menswear fabrics',
    description:
      'All Needle Collection unstitched cuts include generous tailoring allowance suitable for standard and tall builds across XS through XL.',
    columns: [
      { key: 'cutting', label: 'Total Fabric Length', isNumeric: false },
      { key: 'width', label: 'Arz (Fabric Width)', isNumeric: false },
      { key: 'suitability', label: 'Recommended Fit Coverage', isNumeric: false },
    ],
    rows: [
      {
        size: 'Shalwar Kameez (Double Width)',
        valuesInches: ['4.5 Meters (4.9 Yards)', '56 Inches (Bara Arz)', 'Fits sizes XS through XL comfortably'],
      },
      {
        size: 'Kurta Only Cut',
        valuesInches: ['2.5 Meters (2.75 Yards)', '56 Inches (Bara Arz)', 'Fits all stitched lengths up to 44 in'],
      },
      {
        size: 'Single Width Specialty (Boski / Cotton)',
        valuesInches: ['7.0 Meters (7.65 Yards)', '36 Inches (Chhota Arz)', 'Traditional full-suit tailoring cut'],
      },
    ],
  },
};

function formatMeasurement(val: string | number, unit: 'in' | 'cm'): string {
  if (typeof val === 'string') return val;
  if (unit === 'in') return `${val}"`;
  const cm = Math.round(val * 2.54 * 10) / 10;
  return `${cm} cm`;
}

export function SizeGuidePage() {
  const { siteContent } = useStore();
  const [activeCategory, setActiveCategory] = useState<CategoryKey>('kurta');
  const [unit, setUnit] = useState<'in' | 'cm'>('in');
  const captionId = useId();
  const spec = SIZE_SPECS[activeCategory];

  return (
    <HelpPageLayout
      eyebrow="Fit & Tailoring"
      title="Size Guide"
      subtitle="Refined Pakistani menswear proportions crafted for balance, ease of movement, and an impeccable drape across Kurtas, Shalwar Kameez, Waistcoats, and Sherwanis."
    >
      {/* Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10 pb-8 border-b border-hairline">
        {/* Category Selector */}
        <div role="group" aria-label="Garment category" className="flex flex-wrap gap-2">
          {(Object.keys(SIZE_SPECS) as CategoryKey[]).map(key => {
            const item = SIZE_SPECS[key];
            const selected = activeCategory === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveCategory(key)}
                className={`min-h-[44px] px-4 py-2.5 text-xs uppercase tracking-[0.14em] font-medium border transition-colors ${
                  selected
                    ? 'border-oxblood bg-oxblood text-ivory'
                    : 'border-hairline text-ink hover:border-oxblood hover:text-oxblood'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Unit Toggle (hidden for unstitched text table) */}
        {activeCategory !== 'unstitched' && (
          <div className="flex items-center gap-3 self-start lg:self-auto">
            <span className="text-[11px] uppercase tracking-[0.16em] text-stone">Unit:</span>
            <div role="group" aria-label="Measurement units" className="inline-flex border border-hairline bg-parchment p-1">
              <button
                type="button"
                aria-pressed={unit === 'in'}
                onClick={() => setUnit('in')}
                className={`min-h-[38px] px-4 text-xs uppercase tracking-[0.14em] font-medium transition-colors ${
                  unit === 'in' ? 'bg-ivory text-oxblood shadow-xs' : 'text-stone hover:text-ink'
                }`}
              >
                Inches (in)
              </button>
              <button
                type="button"
                aria-pressed={unit === 'cm'}
                onClick={() => setUnit('cm')}
                className={`min-h-[38px] px-4 text-xs uppercase tracking-[0.14em] font-medium transition-colors ${
                  unit === 'cm' ? 'bg-ivory text-oxblood shadow-xs' : 'text-stone hover:text-ink'
                }`}
              >
                Centimeters (cm)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Category Summary + Responsive Data Table */}
      <section className="mb-20">
        <div className="mb-6">
          <h2 className="font-display text-3xl lg:text-4xl text-ink mb-2 nc-balance">{spec.label}</h2>
          <p className="text-stone text-sm lg:text-base max-w-3xl nc-pretty">{spec.description}</p>
        </div>

        <div tabIndex={0} role="region" aria-labelledby={captionId} className="nc-table-wrapper">
          <table className="nc-table">
            <caption id={captionId} className="visually-hidden">
              {spec.caption} ({unit === 'in' ? 'Inches' : 'Centimeters'})
            </caption>
            <thead>
              <tr className="border-b border-hairline">
                <th
                  scope="col"
                  className="text-left text-[11px] uppercase tracking-[0.16em] font-medium text-stone py-4 px-4 lg:px-5 border-r border-hairline/50"
                >
                  {activeCategory === 'unstitched' ? 'Cut Type' : 'Size'}
                </th>
                {spec.columns.map(col => (
                  <th
                    key={col.key}
                    scope="col"
                    className="text-left text-[11px] uppercase tracking-[0.16em] font-medium text-stone py-4 px-4 lg:px-5"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {spec.rows.map(row => (
                <tr key={row.size} className="hover:bg-parchment/40 transition-colors">
                  <th
                    scope="row"
                    className={`text-left py-4 px-4 lg:px-5 font-medium text-ink text-sm lg:text-base border-r border-hairline/50 ${
                      activeCategory !== 'unstitched' ? 'whitespace-nowrap' : ''
                    }`}
                  >
                    {row.size}
                  </th>
                  {row.valuesInches.map((val, idx) => (
                    <td
                      key={spec.columns[idx].key}
                      data-label={spec.columns[idx].label}
                      className={`py-4 px-4 lg:px-5 text-sm text-ink tabular-nums ${
                        spec.columns[idx].isNumeric ? 'whitespace-nowrap' : ''
                      }`}
                    >
                      {formatMeasurement(val, unit)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* How to Measure Yourself */}
      <section className="mb-20">
        <div className="flex items-center gap-3 mb-8">
          <Ruler size={20} className="text-oxblood" aria-hidden="true" />
          <h2 className="font-display text-3xl lg:text-4xl text-ink nc-balance">How to Measure</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Chest (Armpit to Armpit)',
              desc: 'Lay your best-fitting kurta flat and measure 1 inch below the armhole straight across from seam to seam. Use that flat width directly for Kurta & Shalwar Kameez, or double it for Waistcoats & Sherwanis.',
            },
            {
              step: '02',
              title: 'Shoulder (Teera)',
              desc: 'Measure across the upper back from the outer edge of the left shoulder seam straight to the outer edge of the right shoulder seam.',
            },
            {
              step: '03',
              title: 'Sleeve (Bazzu)',
              desc: 'Start at the top outer shoulder seam and run the tape down along a gently relaxed arm to the edge of the cuff.',
            },
            {
              step: '04',
              title: 'Length & Ghera',
              desc: 'Measure vertically from the highest shoulder point next to the collar down to the hem for Length, and straight across the bottom hem for Bottom Width (Ghera).',
            },
          ].map(guide => (
            <div key={guide.step} className="bg-parchment border border-hairline p-6 lg:p-7">
              <p className="text-[11px] uppercase tracking-[0.2em] text-brass mb-3">Step {guide.step}</p>
              <h3 className="font-display text-2xl text-ink mb-3">{guide.title}</h3>
              <p className="text-sm text-stone leading-relaxed nc-pretty">{guide.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tailoring & Shrinkage Advisory + Help CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-parchment border border-hairline p-6 lg:p-8 flex gap-4">
          <Info size={20} className="text-oxblood shrink-0 mt-1" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl text-ink mb-2">Natural Fabric & Fit Guidance</h2>
            <p className="text-sm text-stone leading-relaxed mb-3 nc-pretty">
              Pure Egyptian cotton, khaddar, and linen fibers may experience minor natural settling (up to 0.5 inches in length) after the first cold wash. Wash & Wear and Boski suiting retain their exact cut dimensions.
            </p>
            <p className="text-sm text-stone leading-relaxed nc-pretty">
              Between two sizes? Choose the larger size for breathable summer comfort or easy tailoring adjustments.
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 bg-ink text-ivory p-6 lg:p-8 flex flex-col justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-brass mb-2">Styling Concierge</p>
            <h2 className="font-display text-2xl lg:text-3xl mb-3">Unsure About Your Size?</h2>
            <p className="text-sm text-ivory/75 mb-6 leading-relaxed">
              Share your height and usual collar size with our master tailoring advisors on WhatsApp for an instant fit recommendation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={getWhatsAppUrl(
                siteContent.contactInfo.whatsappNumber,
                'Assalam o Alaikum, I would like help choosing my size from Needle Collection.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-oxblood text-ivory px-5 py-3 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ivory hover:text-ink transition-colors min-h-[44px]"
            >
              <MessageCircle size={15} aria-hidden="true" /> Ask on WhatsApp
            </a>
            <Link
              to="/collections/men"
              className="inline-flex items-center justify-center gap-2 border border-ivory/30 text-ivory px-5 py-3 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ivory hover:text-ink transition-colors min-h-[44px]"
            >
              Shop Menswear <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </HelpPageLayout>
  );
}
