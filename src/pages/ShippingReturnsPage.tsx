import { useId } from 'react';
import { Link } from 'react-router-dom';
import { HelpPageLayout } from '../components/HelpPageLayout';
import { useStore } from '../data/store';
import { Truck, RotateCcw, ShieldCheck, Clock, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

const DELIVERY_ZONES = [
  {
    zone: 'Major Metropolitan Cities',
    coverage: 'Lahore, Karachi, Islamabad, Rawalpindi',
    timeline: '2–3 Working Days',
    fee: 'Rs. 200 (Free above Rs. 3,000)',
  },
  {
    zone: 'Punjab & Khyber Pakhtunkhwa',
    coverage: 'Faisalabad, Multan, Sialkot, Gujranwala, Peshawar & districts',
    timeline: '3–4 Working Days',
    fee: 'Rs. 200 (Free above Rs. 3,000)',
  },
  {
    zone: 'Sindh, Balochistan & Northern Areas',
    coverage: 'Hyderabad, Sukkur, Quetta, Gilgit, Skardu, AJK',
    timeline: '4–5 Working Days',
    fee: 'Rs. 200 (Free above Rs. 3,000)',
  },
  {
    zone: 'Custom Sherwani & Bridal Tailoring',
    coverage: 'Nationwide Insured Courier Dispatch',
    timeline: '5–7 Working Days',
    fee: 'Complimentary Free Delivery',
  },
];

export function ShippingReturnsPage() {
  const { siteContent } = useStore();
  const tableCaptionId = useId();

  return (
    <HelpPageLayout
      eyebrow="Logistics & Care"
      title="Shipping & Returns"
      subtitle="Reliable nationwide courier dispatch across Pakistan with complimentary shipping above Rs. 3,000 and an effortless 7-day return & size exchange guarantee."
    >
      {/* Key Policy Highlights */}
      <section aria-label="Shipping and Return Highlights" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-20">
        {[
          {
            icon: Truck,
            title: 'Free Delivery',
            body: 'Complimentary nationwide delivery on all orders of Rs. 3,000 or more. Flat Rs. 200 courier rate on orders below Rs. 3,000.',
          },
          {
            icon: Clock,
            title: '3–5 Working Days',
            body: 'Same-day warehouse dispatch on verified orders placed before 2:00 PM PKT (Monday–Saturday).',
          },
          {
            icon: RotateCcw,
            title: '7-Day Easy Returns',
            body: 'Hassle-free size exchanges and returns within 7 calendar days of parcel delivery.',
          },
          {
            icon: ShieldCheck,
            title: 'Cash on Delivery & Digital Pay',
            body: 'Pay at your doorstep via COD or prepay smoothly with JazzCash, Easypaisa, Visa/Mastercard, or Bank Transfer.',
          },
        ].map(card => (
          <div key={card.title} className="bg-parchment border border-hairline p-6">
            <card.icon size={22} className="text-oxblood mb-4" aria-hidden="true" />
            <h2 className="font-display text-2xl text-ink mb-2">{card.title}</h2>
            <p className="text-sm text-stone leading-relaxed nc-pretty">{card.body}</p>
          </div>
        ))}
      </section>

      {/* Delivery Zones & Transit Schedule Table */}
      <section className="mb-20">
        <div className="mb-6">
          <p className="text-[11px] uppercase tracking-[0.2em] text-brass mb-2">Nationwide Dispatch</p>
          <h2 className="font-display text-3xl lg:text-4xl text-ink mb-2 nc-balance">
            Estimated Transit Timelines & Rates
          </h2>
          <p className="text-stone text-sm lg:text-base max-w-2xl nc-pretty">
            All Cash on Delivery (COD) orders are verified by a brief WhatsApp or phone confirmation before leaving our atelier to prevent failed deliveries.
          </p>
        </div>

        <div tabIndex={0} role="region" aria-labelledby={tableCaptionId} className="nc-table-wrapper">
          <table className="nc-table">
            <caption id={tableCaptionId} className="visually-hidden">
              Needle Collection delivery zones, transit times, and shipping charges across Pakistan
            </caption>
            <thead>
              <tr className="border-b border-hairline">
                <th scope="col" className="text-left text-[11px] uppercase tracking-[0.16em] font-medium text-stone py-4 px-5">
                  Delivery Region
                </th>
                <th scope="col" className="text-left text-[11px] uppercase tracking-[0.16em] font-medium text-stone py-4 px-5">
                  Cities & Coverage
                </th>
                <th scope="col" className="text-left text-[11px] uppercase tracking-[0.16em] font-medium text-stone py-4 px-5">
                  Transit Time
                </th>
                <th scope="col" className="text-left text-[11px] uppercase tracking-[0.16em] font-medium text-stone py-4 px-5">
                  Shipping Charge
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {DELIVERY_ZONES.map(row => (
                <tr key={row.zone} className="hover:bg-parchment/40 transition-colors">
                  <th scope="row" className="text-left py-4 px-5 font-medium text-ink text-sm border-r border-hairline/50">
                    {row.zone}
                  </th>
                  <td data-label="Cities & Coverage" className="py-4 px-5 text-sm text-stone">
                    {row.coverage}
                  </td>
                  <td data-label="Transit Time" className="py-4 px-5 text-sm text-ink font-medium tabular-nums">
                    {row.timeline}
                  </td>
                  <td data-label="Shipping Charge" className="py-4 px-5 text-sm text-ink">
                    {row.fee}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 7-Day Returns & Exchanges Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-20">
        <div className="lg:col-span-7 space-y-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-brass mb-2">Satisfaction Guarantee</p>
            <h2 className="font-display text-3xl lg:text-4xl text-ink mb-4 nc-balance">
              7-Day Returns & Size Exchanges
            </h2>
            <p className="text-stone leading-relaxed nc-pretty">
              We stand behind every stitch. If the fit is not right or your parcel arrives with a defect, our team makes exchanges and returns straightforward within 7 days of delivery.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="border border-hairline p-6 bg-ivory">
              <div className="flex items-center gap-2 text-sage mb-3">
                <CheckCircle2 size={18} aria-hidden="true" />
                <h3 className="text-xs uppercase tracking-[0.16em] font-medium text-ink">Eligible for Return / Exchange</h3>
              </div>
              <ul className="space-y-2.5 text-sm text-stone list-disc pl-4">
                <li>Unworn, unwashed garments in original condition with zero perfume/odor marks.</li>
                <li>All original woven tags, buttons, and protective packaging intact.</li>
                <li>Request submitted within 7 calendar days of receiving the parcel.</li>
                <li>Damaged or incorrect garment received (pickup charges waived in full).</li>
              </ul>
            </div>

            <div className="border border-hairline p-6 bg-ivory">
              <div className="flex items-center gap-2 text-terracotta mb-3">
                <AlertCircle size={18} aria-hidden="true" />
                <h3 className="text-xs uppercase tracking-[0.16em] font-medium text-ink">Non-Returnable Exceptions</h3>
              </div>
              <ul className="space-y-2.5 text-sm text-stone list-disc pl-4">
                <li>Made-to-measure bespoke Sherwanis or altered garments cut to custom specifications.</li>
                <li>Unstitched fabric that has been soaked, cut, or stitched after delivery.</li>
                <li>Final-sale clearance items (unless received damaged or faulty).</li>
                <li>Items returned after the 7-day window without prior approval.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Step by step exchange */}
        <div className="lg:col-span-5 bg-parchment border border-hairline p-6 lg:p-8">
          <p className="text-[11px] uppercase tracking-[0.2em] text-brass mb-2">How It Works</p>
          <h3 className="font-display text-2xl lg:text-3xl text-ink mb-6">Exchange & Refund Process</h3>
          <ol className="space-y-5">
            {[
              {
                num: '01',
                title: 'Notify Our Concierge',
                desc: `Reach out via our Contact form or WhatsApp (${siteContent.contactInfo.whatsappNumber}) with your Order # and preferred replacement size.`,
              },
              {
                num: '02',
                title: 'Pack & Hand Over Parcel',
                desc: 'Seal the garment in its original packaging. Our courier partner collects from your doorstep or accepts drop-off.',
              },
              {
                num: '03',
                title: 'Atelier Quality Check',
                desc: 'Upon arrival at our Lahore studio, items are inspected within 24–48 working hours.',
              },
              {
                num: '04',
                title: 'Replacement Dispatch or Refund',
                desc: 'Exchange sizes ship immediately. Approved cash/digital refunds are issued via bank transfer or JazzCash/Easypaisa within 3–5 business days.',
              },
            ].map(step => (
              <li key={step.num} className="flex gap-4">
                <span className="w-8 h-8 shrink-0 bg-oxblood text-ivory flex items-center justify-center text-xs font-medium tabular-nums">
                  {step.num}
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">{step.title}</p>
                  <p className="text-xs text-stone mt-1 leading-relaxed">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="bg-parchment border border-hairline p-6 lg:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-2xl lg:text-3xl text-ink mb-1">Need to Check a Shipment or Request a Return?</h2>
          <p className="text-sm text-stone">Have your Order # (e.g. NC-2026-1024) ready for fastest assistance.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/track-order"
            className="inline-flex items-center justify-center gap-2 bg-oxblood text-ivory px-6 py-3.5 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors min-h-[44px]"
          >
            Track Order <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link
            to="/contact-us"
            className="inline-flex items-center justify-center gap-2 border border-ink text-ink px-6 py-3.5 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink hover:text-ivory transition-colors min-h-[44px]"
          >
            Initiate Exchange
          </Link>
        </div>
      </div>
    </HelpPageLayout>
  );
}
