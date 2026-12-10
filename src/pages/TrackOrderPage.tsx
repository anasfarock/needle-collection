import { useState, useEffect, useRef, FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HelpPageLayout } from '../components/HelpPageLayout';
import { useStore, getWhatsAppUrl, Order, formatPaymentMethod, getPaymentStatusMeta } from '../data/store';
import { PackageCheck, Search, AlertCircle, CheckCircle2, Truck, Clock, MessageCircle, ArrowRight, XCircle, ShieldCheck } from 'lucide-react';

interface TrackedOrder {
  orderNumber: string;
  status: 'pending' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: Order['paymentStatus'];
  paymentMethod: string;
  hasPaymentScreenshot?: boolean;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  createdAt: string;
  updatedAt: string;
  shippingAddress?: {
    city?: string;
    area?: string;
  };
  items: {
    product: { id: string; title: string; slug: string; images: string[] };
    quantity: number;
    size: string;
    color: string;
    price: number;
  }[];
}

interface TimelineStep {
  key: string;
  label: string;
  desc: string;
  state: 'completed' | 'current' | 'rejected' | 'pending';
}

const ORDER_STEPS = [
  { key: 'pending', label: 'Order Placed', desc: 'Received in our system and awaiting verification.' },
  { key: 'confirmed', label: 'Confirmed', desc: 'Verified by our concierge for stitching & dispatch.' },
  { key: 'packed', label: 'Packed at Atelier', desc: 'Quality checked, pressed, and sealed for courier pickup.' },
  { key: 'shipped', label: 'Out for Delivery', desc: 'Handed to courier partner en route to your city.' },
  { key: 'delivered', label: 'Delivered', desc: 'Successfully delivered to the destination address.' },
] as const;

function buildTimelineSteps(order: TrackedOrder): TimelineStep[] {
  const stageMap: Record<TrackedOrder['status'], number> = {
    pending: 0,
    confirmed: 1,
    packed: 2,
    shipped: 3,
    delivered: 4,
    cancelled: 0,
  };
  const stageIdx = stageMap[order.status] ?? 0;

  if (order.paymentMethod !== 'bank_transfer') {
    return ORDER_STEPS.map((st, idx) => ({
      key: st.key,
      label: st.label,
      desc: st.desc,
      state:
        order.status === 'delivered'
          ? 'completed'
          : idx < stageIdx
          ? 'completed'
          : idx === stageIdx
          ? 'current'
          : 'pending',
    }));
  }

  const isApproved = order.paymentStatus === 'approved' || order.paymentStatus === 'paid';
  const isRejected = order.paymentStatus === 'rejected';

  const steps: TimelineStep[] = [
    {
      key: 'pending',
      label: 'Order Placed',
      desc: 'Order received along with your bank transfer receipt.',
      state: 'completed',
    },
    {
      key: 'payment_verification',
      label: isRejected ? 'Payment Rejected' : isApproved ? 'Payment Approved' : 'Pending Payment',
      desc: isRejected
        ? 'Transfer screenshot could not be verified. Please contact support on WhatsApp.'
        : isApproved
        ? 'Your bank transfer has been verified and approved by our team.'
        : 'Our team is verifying your uploaded bank transfer screenshot.',
      state: isRejected ? 'rejected' : isApproved ? 'completed' : 'current',
    },
  ];

  ORDER_STEPS.slice(1).forEach((st, sliceIdx) => {
    const stepStage = sliceIdx + 1;
    let state: TimelineStep['state'] = 'pending';
    if (!isRejected && (isApproved || stageIdx >= stepStage)) {
      if (order.status === 'delivered') {
        state = 'completed';
      } else if (stageIdx === 0 && isApproved) {
        state = stepStage === 1 ? 'current' : 'pending';
      } else if (stepStage < stageIdx) {
        state = 'completed';
      } else if (stepStage === stageIdx) {
        state = 'current';
      }
    }
    steps.push({
      key: st.key,
      label: st.label,
      desc: st.desc,
      state,
    });
  });

  return steps;
}

export function TrackOrderPage() {
  const { orders, siteContent } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQueryOrder = searchParams.get('order') || '';

  const [orderNumber, setOrderNumber] = useState(initialQueryOrder);
  const [phone, setPhone] = useState('');
  const [orderError, setOrderError] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [loading, setLoading] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const orderInputRef = useRef<HTMLInputElement>(null);

  const normalizePhoneDigits = (val?: string) => {
    const digits = (val || '').replace(/\D/g, '');
    return digits.length >= 9 ? digits.slice(-10) : digits;
  };

  const performLookup = async (targetOrderNum: string, targetPhone: string) => {
    const trimmedOrder = targetOrderNum.trim();
    if (!trimmedOrder) {
      setOrderError('Please enter your Order Number (for example, NC-2026-1024).');
      orderInputRef.current?.focus();
      return;
    }

    setOrderError('');
    setLookupError('');
    setLoading(true);
    setHasSearched(true);

    try {
      const qs = new URLSearchParams({ orderNumber: trimmedOrder });
      if (targetPhone.trim()) qs.set('phone', targetPhone.trim());

      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (res.ok && data?.order) {
          setTrackedOrder(data.order);
          setLoading(false);
          return;
        }
        if (res.status === 404) {
          // Check in-memory store fallback just in case order was placed offline
          const localMatch = findLocalOrder(trimmedOrder, targetPhone);
          if (localMatch) {
            setTrackedOrder(localMatch);
            setLoading(false);
            return;
          }
          setTrackedOrder(null);
          setLookupError(data?.error || 'No matching order was found. Please verify your Order Number and phone number.');
          setLoading(false);
          return;
        }
      }
    } catch {
      // Fallback to in-memory store if offline
    }

    const fallbackMatch = findLocalOrder(trimmedOrder, targetPhone);
    if (fallbackMatch) {
      setTrackedOrder(fallbackMatch);
    } else {
      setTrackedOrder(null);
      setLookupError('No matching order was found. Please check your Order Number or contact us on WhatsApp.');
    }
    setLoading(false);
  };

  const findLocalOrder = (targetOrderNum: string, targetPhone: string): TrackedOrder | null => {
    const normalizedOrder = targetOrderNum.trim().toUpperCase();
    const match = orders.find(o => o.orderNumber.trim().toUpperCase() === normalizedOrder);
    if (!match) return null;
    if (targetPhone.trim()) {
      const targetDigits = normalizePhoneDigits(targetPhone);
      const custDigits = normalizePhoneDigits(match.customer?.phone);
      const shipDigits = normalizePhoneDigits(match.shippingAddress?.phone);
      if (targetDigits !== custDigits && targetDigits !== shipDigits) {
        return null;
      }
    }
    return match;
  };

  useEffect(() => {
    if (initialQueryOrder) {
      performLookup(initialQueryOrder, '');
    }
  }, [initialQueryOrder]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (orderNumber.trim()) {
      setSearchParams({ order: orderNumber.trim() });
    }
    performLookup(orderNumber, phone);
  };

  const timelineSteps = trackedOrder ? buildTimelineSteps(trackedOrder) : [];
  const paymentMeta = trackedOrder ? getPaymentStatusMeta(trackedOrder.paymentStatus) : null;

  return (
    <HelpPageLayout
      eyebrow="Order Status"
      title="Track Order"
      subtitle="Follow your tailored pieces from our atelier in Lahore right to your doorstep anywhere across Pakistan."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Lookup Form */}
        <div className="lg:col-span-5 bg-parchment border border-hairline p-6 lg:p-8">
          <div className="flex items-center gap-3 mb-2">
            <PackageCheck size={20} className="text-oxblood" aria-hidden="true" />
            <h2 id="track-form-heading" className="font-display text-2xl lg:text-3xl text-ink">
              Order Lookup
            </h2>
          </div>
          <p className="text-sm text-stone mb-6 nc-pretty">
            Enter your Order Number from your checkout confirmation screen or SMS/WhatsApp message.
          </p>

          <form aria-labelledby="track-form-heading" onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="track-order-number" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-ink mb-1">
                Order Number <span aria-hidden="true" className="text-terracotta">*</span>
              </label>
              <span id="track-order-hint" className="block text-xs text-stone mb-2">
                Format: NC-2026-1024
              </span>
              <input
                ref={orderInputRef}
                id="track-order-number"
                name="orderNumber"
                type="text"
                required
                value={orderNumber}
                onChange={e => {
                  setOrderNumber(e.target.value);
                  if (orderError && e.target.value.trim()) setOrderError('');
                }}
                onBlur={() => {
                  if (!orderNumber.trim()) {
                    setOrderError('Please enter your Order Number (for example, NC-2026-1024).');
                  }
                }}
                placeholder="NC-2026-1024"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                enterKeyHint="next"
                aria-invalid={orderError ? 'true' : 'false'}
                aria-describedby={orderError ? 'track-order-hint track-order-error' : 'track-order-hint'}
                className={`nc-input w-full bg-ivory border px-4 py-3 text-sm outline-none focus:border-oxblood transition-colors ${
                  orderError ? 'user-invalid-fallback border-terracotta' : 'border-hairline'
                }`}
              />
              {orderError && (
                <div id="track-order-error" className="flex items-center gap-1.5 text-terracotta text-xs mt-1.5">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{orderError}</span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="track-order-phone" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-ink mb-1">
                Phone Number <span className="text-stone normal-case tracking-normal">(Optional verification)</span>
              </label>
              <span id="track-phone-hint" className="block text-xs text-stone mb-2">
                Mobile number used at checkout (e.g. 0300-1234567)
              </span>
              <input
                id="track-order-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="search"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="0300-1234567"
                aria-describedby="track-phone-hint"
                className="nc-input w-full bg-ivory border border-hairline px-4 py-3 text-sm outline-none focus:border-oxblood transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] bg-oxblood text-ivory py-3.5 px-6 text-[11px] uppercase tracking-[0.18em] font-medium hover:bg-ink transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
            >
              <Search size={15} aria-hidden="true" />
              {loading ? 'Checking Status...' : 'Track Order'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-hairline flex items-center justify-between gap-4">
            <span className="text-xs text-stone">Can&apos;t find your order #?</span>
            <a
              href={getWhatsAppUrl(
                siteContent.contactInfo.whatsappNumber,
                'Assalam o Alaikum, I need help finding my Needle Collection order.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-oxblood hover:underline inline-flex items-center gap-1.5 py-2"
            >
              <MessageCircle size={13} aria-hidden="true" /> Chat on WhatsApp
            </a>
          </div>
        </div>

        {/* Result Pane */}
        <div className="lg:col-span-7" aria-live="polite">
          {!hasSearched && !loading && (
            <div className="border border-hairline bg-ivory p-8 lg:p-12">
              <p className="text-[11px] uppercase tracking-[0.2em] text-brass mb-2">How Tracking Works</p>
              <h3 className="font-display text-3xl text-ink mb-6">Five Steps From Atelier to Doorstep</h3>
              <ol className="space-y-4">
                {ORDER_STEPS.map((st, idx) => (
                  <li key={st.key} className="flex items-start gap-4 pb-4 border-b border-hairline last:border-b-0 last:pb-0">
                    <span className="w-7 h-7 shrink-0 bg-parchment border border-hairline text-xs font-medium flex items-center justify-center tabular-nums">
                      0{idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-ink">{st.label}</p>
                      <p className="text-xs text-stone mt-0.5">{st.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {hasSearched && lookupError && !loading && (
            <div role="status" className="border border-terracotta/40 bg-parchment p-8 text-center">
              <AlertCircle size={32} className="text-terracotta mx-auto mb-3" aria-hidden="true" />
              <h3 className="font-display text-2xl text-ink mb-2">Order Not Found</h3>
              <p className="text-sm text-stone max-w-md mx-auto mb-6">{lookupError}</p>
              <div className="flex flex-wrap justify-center gap-3">
                <a
                  href={getWhatsAppUrl(
                    siteContent.contactInfo.whatsappNumber,
                    `Assalam o Alaikum, I'm trying to track order #${orderNumber.trim()} and could use assistance.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-oxblood text-ivory px-6 py-3 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors min-h-[44px]"
                >
                  <MessageCircle size={15} aria-hidden="true" /> Ask Support on WhatsApp
                </a>
                <Link
                  to="/contact-us"
                  className="inline-flex items-center gap-2 border border-ink text-ink px-6 py-3 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink hover:text-ivory transition-colors min-h-[44px]"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          )}

          {trackedOrder && !loading && (
            <div className="border border-hairline bg-ivory p-6 lg:p-8 space-y-8">
              {/* Top Meta Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-hairline">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-brass mb-1">Order Details</p>
                  <h3 className="font-display text-3xl text-ink">#{trackedOrder.orderNumber}</h3>
                  <p className="text-xs text-stone mt-1">
                    Placed on{' '}
                    {new Date(trackedOrder.createdAt).toLocaleDateString('en-PK', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                    {trackedOrder.shippingAddress?.city ? ` · Destination: ${trackedOrder.shippingAddress.city}` : ''}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <span
                    className={`inline-block text-[10px] uppercase tracking-[0.16em] font-medium px-3 py-1.5 ${
                      trackedOrder.status === 'cancelled'
                        ? 'bg-terracotta/15 text-terracotta'
                        : trackedOrder.status === 'delivered'
                        ? 'bg-sage/15 text-sage'
                        : 'bg-oxblood/10 text-oxblood'
                    }`}
                  >
                    {trackedOrder.status}
                  </span>
                  <div className="mt-2 flex flex-wrap sm:justify-end items-center gap-2">
                    <span className="text-xs text-stone">
                      {formatPaymentMethod(trackedOrder.paymentMethod)}
                    </span>
                    {paymentMeta && (
                      <span className={`text-[10px] uppercase tracking-[0.14em] font-medium px-2 py-0.5 ${paymentMeta.badgeClass}`}>
                        {paymentMeta.label}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {trackedOrder.paymentMethod === 'bank_transfer' && trackedOrder.status !== 'cancelled' && (
                <div className={`p-4 border flex items-start gap-3 ${
                  trackedOrder.paymentStatus === 'approved' || trackedOrder.paymentStatus === 'paid'
                    ? 'bg-sage/10 border-sage/30'
                    : trackedOrder.paymentStatus === 'rejected'
                    ? 'bg-oxblood/10 border-oxblood/30'
                    : 'bg-brass/10 border-brass/30'
                }`}>
                  <ShieldCheck
                    size={18}
                    className={`shrink-0 mt-0.5 ${
                      trackedOrder.paymentStatus === 'approved' || trackedOrder.paymentStatus === 'paid'
                        ? 'text-sage'
                        : trackedOrder.paymentStatus === 'rejected'
                        ? 'text-oxblood'
                        : 'text-brass'
                    }`}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] font-medium text-ink">
                      {trackedOrder.paymentStatus === 'approved' || trackedOrder.paymentStatus === 'paid'
                        ? 'Payment Approved'
                        : trackedOrder.paymentStatus === 'rejected'
                        ? 'Payment Verification Issue'
                        : 'Pending Payment Verification'}
                    </p>
                    <p className="text-xs text-stone mt-1 leading-relaxed">
                      {trackedOrder.paymentStatus === 'approved' || trackedOrder.paymentStatus === 'paid'
                        ? 'Your bank transfer screenshot has been verified and payment is approved.'
                        : trackedOrder.paymentStatus === 'rejected'
                        ? 'We could not verify the uploaded transfer receipt. Please share your receipt on WhatsApp for assistance.'
                        : 'Your bank transfer screenshot has been received and is awaiting admin verification.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Cancelled state or Progress Timeline */}
              {trackedOrder.status === 'cancelled' ? (
                <div className="bg-parchment border border-terracotta/30 p-5 flex items-start gap-3">
                  <XCircle size={20} className="text-terracotta shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-ink">This order has been cancelled</p>
                    <p className="text-xs text-stone mt-1">
                      If you did not request this cancellation or need assistance placing a replacement order, please message our team on WhatsApp.
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  <h4 className="text-[11px] uppercase tracking-[0.18em] text-stone mb-4">Shipment & Payment Progress</h4>
                  <ol aria-label="Order progress" className="space-y-4">
                    {timelineSteps.map(st => {
                      const isCompleted = st.state === 'completed';
                      const isCurrent = st.state === 'current';
                      const isRejected = st.state === 'rejected';
                      return (
                        <li
                          key={st.key}
                          aria-current={isCurrent ? 'step' : undefined}
                          className="flex items-start gap-4"
                        >
                          <div
                            className={`w-7 h-7 shrink-0 flex items-center justify-center rounded-full border ${
                              isCompleted
                                ? 'bg-sage border-sage text-ivory'
                                : isRejected
                                ? 'bg-terracotta border-terracotta text-ivory'
                                : isCurrent
                                ? 'bg-oxblood border-oxblood text-ivory'
                                : 'bg-parchment border-hairline text-stone'
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 size={14} aria-hidden="true" />
                            ) : isRejected ? (
                              <XCircle size={14} aria-hidden="true" />
                            ) : isCurrent ? (
                              <Truck size={14} aria-hidden="true" />
                            ) : (
                              <Clock size={12} aria-hidden="true" />
                            )}
                          </div>
                          <div className="flex-1 pb-3 border-b border-hairline/60 last:border-b-0">
                            <p className={`text-sm font-medium ${isCompleted || isCurrent || isRejected ? 'text-ink' : 'text-stone'}`}>
                              {st.label}
                              {isCurrent && (
                                <span className="ml-2 text-[10px] uppercase tracking-[0.14em] text-oxblood">
                                  · Current Stage
                                </span>
                              )}
                              {isRejected && (
                                <span className="ml-2 text-[10px] uppercase tracking-[0.14em] text-terracotta">
                                  · Action Needed
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-stone mt-0.5">{st.desc}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

              {/* Order Items */}
              <div>
                <h4 className="text-[11px] uppercase tracking-[0.18em] text-stone mb-3">Items in Order</h4>
                <div className="divide-y divide-hairline border border-hairline">
                  {trackedOrder.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-4 p-4 bg-parchment/30">
                      {item.product?.images?.[0] && (
                        <img
                          src={item.product.images[0]}
                          alt={item.product.title}
                          className="w-12 h-16 object-cover bg-parchment shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-ink truncate">{item.product?.title || 'Garment'}</p>
                        <p className="text-xs text-stone mt-0.5">
                          {[item.color, item.size, `Qty ${item.quantity}`].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <span className="text-sm font-medium text-ink tabular-nums shrink-0">
                        Rs. {(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Summary */}
              <div className="bg-parchment p-5 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-stone">Subtotal</span>
                  <span className="tabular-nums">Rs. {trackedOrder.subtotal.toLocaleString()}</span>
                </div>
                {trackedOrder.discount > 0 && (
                  <div className="flex justify-between text-sage">
                    <span>Discount</span>
                    <span className="tabular-nums">- Rs. {trackedOrder.discount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-stone">Shipping</span>
                  <span className="tabular-nums">
                    {trackedOrder.shipping === 0 ? 'Free' : `Rs. ${trackedOrder.shipping.toLocaleString()}`}
                  </span>
                </div>
                <div className="border-t border-hairline pt-2.5 flex justify-between font-medium text-base text-ink">
                  <span>Total</span>
                  <span className="tabular-nums">Rs. {trackedOrder.total.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <a
                  href={getWhatsAppUrl(
                    siteContent.contactInfo.whatsappNumber,
                    `Assalam o Alaikum, I am inquiring about Order #${trackedOrder.orderNumber}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-oxblood text-ivory px-5 py-3 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors min-h-[44px]"
                >
                  <MessageCircle size={15} aria-hidden="true" /> Ask About This Order
                </a>
                <Link
                  to="/shipping-returns"
                  className="inline-flex items-center gap-1.5 text-xs text-stone hover:text-oxblood transition-colors py-2"
                >
                  View Shipping & Returns Policy <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </HelpPageLayout>
  );
}
