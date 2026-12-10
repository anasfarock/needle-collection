import { useState, ChangeEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useStore, Order } from '../data/store';
import { uploadCompressedImage } from '../utils/imageUpload';
import { Check, Lock, Truck, Phone, CreditCard, Building2, Upload, Copy, X, Clock, AlertCircle } from 'lucide-react';

const cities = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala'];

export function CheckoutPage() {
  const { cart, clearCart, addOrder, siteContent } = useStore();
  const bankDetails = siteContent.bankDetails;
  const [step] = useState(1);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [placedTotal, setPlacedTotal] = useState(0);

  const [form, setForm] = useState({
    phone: '', email: '', name: '', address: '', city: '', area: '', landmark: '',
    paymentMethod: 'cod' as 'cod' | 'bank_transfer',
    notes: '',
  });
  const [paymentScreenshot, setPaymentScreenshot] = useState('');
  const [screenshotName, setScreenshotName] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedField, setCopiedField] = useState<'account' | 'iban' | null>(null);

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const shipping = subtotal >= 3000 ? 0 : 200;
  const total = subtotal + shipping;

  const handleCopyText = async (value: string, field: 'account' | 'iban') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard blocked in some embedded browsers; selectable text still works
    }
  };

  const handleScreenshotChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMessage('');
    setUploadingProof(true);
    try {
      const uploadedUrl = await uploadCompressedImage(file, {
        endpoint: '/api/orders/upload-proof',
        maxWidth: 960,
        maxHeight: 1280,
        quality: 0.8,
      });
      setPaymentScreenshot(uploadedUrl);
      setScreenshotName(file.name);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to upload payment screenshot.');
    } finally {
      setUploadingProof(false);
    }
  };

  const handlePlaceOrder = async () => {
    setErrorMessage('');
    if (!form.phone.trim() || !form.name.trim() || !form.address.trim() || !form.city) {
      setErrorMessage('Please fill in all required contact and delivery fields (*).');
      return;
    }
    if (form.paymentMethod === 'bank_transfer' && !paymentScreenshot) {
      setErrorMessage('Please upload a screenshot of your bank transfer confirmation before placing the order.');
      return;
    }

    setSubmitting(true);
    const orderNum = `NC-2026-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const order: Order = {
      id: `o${Date.now()}`,
      orderNumber: orderNum,
      customer: {
        id: `c${Date.now()}`,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        city: form.city,
        totalOrders: 1,
        totalSpent: total,
        createdAt: new Date().toISOString(),
      },
      items: cart.map(item => ({
        product: item.product,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        price: item.product.price,
      })),
      subtotal,
      discount: 0,
      shipping,
      total,
      status: 'pending',
      paymentStatus: form.paymentMethod === 'bank_transfer' ? 'pending_verification' : 'unpaid',
      paymentMethod: form.paymentMethod,
      shippingAddress: {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        address: form.address.trim(),
        city: form.city,
        area: form.area.trim(),
        landmark: form.landmark.trim() || undefined,
      },
      notes: form.notes.trim() || undefined,
      paymentScreenshot: form.paymentMethod === 'bank_transfer' ? paymentScreenshot : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      const savedOrder = await addOrder(order);
      setPlacedTotal(total);
      setOrderNumber(savedOrder.orderNumber || orderNum);
      setOrderPlaced(true);
      clearCart();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to place your order right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (orderPlaced) {
    return (
      <div className="pt-32 pb-24 min-h-screen">
        <div className="max-w-lg mx-auto px-6 text-center">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${
            form.paymentMethod === 'bank_transfer' ? 'bg-brass/15' : 'bg-sage/10'
          }`}>
            {form.paymentMethod === 'bank_transfer' ? (
              <Clock size={30} className="text-brass" />
            ) : (
              <Check size={32} className="text-sage" />
            )}
          </div>
          <h1 className="font-display text-4xl mb-3">
            {form.paymentMethod === 'bank_transfer' ? 'Order Received' : 'Order Confirmed'}
          </h1>
          <p className="text-stone mb-2">
            {form.paymentMethod === 'bank_transfer'
              ? 'Your bank transfer screenshot is now pending verification.'
              : 'Thank you for your order!'}
          </p>
          <p className="text-lg font-medium mb-8">Order #{orderNumber}</p>

          <div className="bg-parchment border border-hairline p-6 mb-6 text-left">
            <p className="text-sm text-stone mb-2">Estimated delivery: 3-5 business days</p>
            <p className="text-sm text-stone">We'll send a WhatsApp update to your phone number shortly.</p>
          </div>

          {form.paymentMethod === 'cod' && (
            <div className="bg-parchment border border-hairline p-6 mb-8 text-left">
              <p className="text-sm font-medium mb-2">Cash on Delivery</p>
              <p className="text-sm text-stone">Please keep Rs. {placedTotal.toLocaleString()} ready at the time of delivery. Our courier partner will call you to confirm before dispatch.</p>
            </div>
          )}

          {form.paymentMethod === 'bank_transfer' && (
            <div className="bg-brass/10 border border-brass/30 p-6 mb-8 text-left">
              <p className="text-xs uppercase tracking-[0.18em] text-brass font-medium mb-2">
                Pending Payment Verification
              </p>
              <p className="text-sm text-ink mb-2">
                We have received your transfer screenshot for <span className="font-medium tabular-nums">Rs. {placedTotal.toLocaleString()}</span>.
              </p>
              <p className="text-xs text-stone leading-relaxed">
                Our team verifies transfers promptly and updates your status to <strong>Payment Approved</strong>. You can monitor live payment verification progress on the Track Order page.
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-4 justify-center">
            <Link to={`/track-order?order=${encodeURIComponent(orderNumber)}`} className="inline-flex items-center gap-2 border border-ink text-ink px-8 py-4 text-[11px] uppercase tracking-[0.18em] font-medium hover:bg-ink hover:text-ivory transition-smooth">
              Track Order
            </Link>
            <Link to="/" className="inline-flex items-center gap-2 bg-oxblood text-ivory px-8 py-4 text-[11px] uppercase tracking-[0.18em] font-medium hover:bg-ink transition-smooth">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  return (
    <div className="pt-28 pb-24">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-16">
        <h1 className="font-display text-4xl mb-8">Checkout</h1>

        {/* Progress */}
        <div className="flex items-center gap-4 mb-12">
          {['Contact', 'Delivery', 'Payment'].map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              <div className={`w-7 h-7 flex items-center justify-center text-xs font-medium ${step > i + 1 ? 'bg-sage text-ivory' : step === i + 1 ? 'bg-oxblood text-ivory' : 'bg-parchment text-stone'}`}>
                {step > i + 1 ? <Check size={14} /> : i + 1}
              </div>
              <span className={`text-xs uppercase tracking-[0.15em] ${step === i + 1 ? 'text-ink font-medium' : 'text-stone'}`}>{label}</span>
              {i < 2 && <div className="w-8 h-px bg-hairline mx-2" />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Form */}
          <div className="lg:col-span-7">
            {/* Contact */}
            <div className="mb-10">
              <h2 className="text-[11px] uppercase tracking-[0.18em] font-medium mb-4 flex items-center gap-2">
                <Phone size={14} /> Contact Information
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-stone mb-1 block">Phone Number *</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    placeholder="03XX-XXXXXXX"
                    className="w-full border-b border-hairline py-3 text-sm outline-none focus:border-oxblood transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs text-stone mb-1 block">Email (optional)</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    placeholder="your@email.com"
                    className="w-full border-b border-hairline py-3 text-sm outline-none focus:border-oxblood transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* Delivery */}
            <div className="mb-10">
              <h2 className="text-[11px] uppercase tracking-[0.18em] font-medium mb-4 flex items-center gap-2">
                <Truck size={14} /> Delivery Address
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-stone mb-1 block">Full Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    className="w-full border-b border-hairline py-3 text-sm outline-none focus:border-oxblood transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs text-stone mb-1 block">Address *</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={e => setForm({ ...form, address: e.target.value })}
                    className="w-full border-b border-hairline py-3 text-sm outline-none focus:border-oxblood transition-colors"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-stone mb-1 block">City *</label>
                    <select
                      value={form.city}
                      onChange={e => setForm({ ...form, city: e.target.value })}
                      className="w-full border-b border-hairline py-3 text-sm outline-none focus:border-oxblood transition-colors bg-transparent"
                    >
                      <option value="">Select city</option>
                      {cities.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-stone mb-1 block">Area</label>
                    <input
                      type="text"
                      value={form.area}
                      onChange={e => setForm({ ...form, area: e.target.value })}
                      className="w-full border-b border-hairline py-3 text-sm outline-none focus:border-oxblood transition-colors"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-stone mb-1 block">Landmark (optional)</label>
                  <input
                    type="text"
                    value={form.landmark}
                    onChange={e => setForm({ ...form, landmark: e.target.value })}
                    className="w-full border-b border-hairline py-3 text-sm outline-none focus:border-oxblood transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* Payment */}
            <div className="mb-10">
              <h2 className="text-[11px] uppercase tracking-[0.18em] font-medium mb-4 flex items-center gap-2">
                <CreditCard size={14} /> Payment Method
              </h2>
              <div className="space-y-3">
                {[
                  { value: 'cod' as const, label: 'Cash on Delivery', desc: 'Pay in cash when you receive your order' },
                  { value: 'bank_transfer' as const, label: 'Bank Transfer', desc: 'Transfer bill amount & upload payment screenshot' },
                ].map(method => (
                  <label
                    key={method.value}
                    className={`flex items-center gap-4 p-4 min-h-[56px] border cursor-pointer transition-colors ${
                      form.paymentMethod === method.value
                        ? 'border-oxblood bg-oxblood/5'
                        : 'border-hairline hover:border-stone'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={method.value}
                      checked={form.paymentMethod === method.value}
                      onChange={e => {
                        setForm({ ...form, paymentMethod: e.target.value as 'cod' | 'bank_transfer' });
                        setErrorMessage('');
                      }}
                      className="accent-oxblood w-4 h-4 shrink-0"
                    />
                    <div>
                      <p className="text-sm font-medium">{method.label}</p>
                      <p className="text-xs text-stone">{method.desc}</p>
                    </div>
                  </label>
                ))}
              </div>

              {form.paymentMethod === 'bank_transfer' && (
                <div className="mt-4 bg-parchment border border-hairline p-5 lg:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hairline">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-medium text-ink">
                      <Building2 size={15} className="text-oxblood" />
                      <span>Official Bank Account Details</span>
                    </div>
                    <span className="text-xs font-medium text-oxblood bg-oxblood/10 px-2.5 py-1 tabular-nums">
                      Pay Exact Amount: Rs. {total.toLocaleString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-stone mb-1">Bank Name</p>
                      <p className="font-medium text-ink">{bankDetails.bankName}</p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-stone mb-1">Account Title</p>
                      <p className="font-medium text-ink">{bankDetails.accountTitle}</p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-stone mb-1">Account Number</p>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-medium text-ink select-all">
                          {bankDetails.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(bankDetails.accountNumber, 'account')}
                          className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 border border-hairline bg-ivory hover:border-oxblood text-ink transition-colors"
                        >
                          {copiedField === 'account' ? <Check size={12} className="text-sage" /> : <Copy size={12} />}
                          {copiedField === 'account' ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                    {bankDetails.iban && (
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-stone mb-1">IBAN</p>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-ink break-all select-all">
                            {bankDetails.iban}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(bankDetails.iban, 'iban')}
                            className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 border border-hairline bg-ivory hover:border-oxblood text-ink shrink-0 transition-colors"
                          >
                            {copiedField === 'iban' ? <Check size={12} className="text-sage" /> : <Copy size={12} />}
                            {copiedField === 'iban' ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {bankDetails.instructions && (
                    <p className="text-xs text-stone leading-relaxed border-t border-hairline pt-3">
                      {bankDetails.instructions}
                    </p>
                  )}

                  {/* Payment Screenshot Upload */}
                  <div className="pt-2">
                    <label
                      htmlFor="payment-screenshot-upload"
                      className="text-xs uppercase tracking-[0.14em] font-medium text-ink block mb-2"
                    >
                      Upload Payment Screenshot *
                    </label>
                    <input
                      id="payment-screenshot-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleScreenshotChange}
                      className="sr-only"
                    />

                    {!paymentScreenshot ? (
                      <label
                        htmlFor="payment-screenshot-upload"
                        className="flex flex-col items-center justify-center gap-2 border border-dashed border-stone/40 bg-ivory p-6 min-h-[112px] cursor-pointer hover:border-oxblood hover:bg-oxblood/5 transition-colors text-center"
                      >
                        <Upload size={20} className="text-oxblood" />
                        <span className="text-sm font-medium text-ink">
                          {uploadingProof ? 'Uploading & optimizing screenshot...' : 'Click to upload transfer screenshot'}
                        </span>
                        <span className="text-xs text-stone">
                          PNG, JPG or WebP showing transaction reference & Rs. {total.toLocaleString()}
                        </span>
                      </label>
                    ) : (
                      <div className="bg-ivory border border-sage/40 p-3 flex items-center gap-4">
                        <a
                          href={paymentScreenshot}
                          target="_blank"
                          rel="noreferrer"
                          className="w-16 h-20 bg-parchment border border-hairline shrink-0 overflow-hidden"
                        >
                          <img
                            src={paymentScreenshot}
                            alt="Uploaded bank transfer receipt"
                            className="w-full h-full object-cover"
                          />
                        </a>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs uppercase tracking-wider text-sage font-medium flex items-center gap-1">
                            <Check size={13} /> Screenshot Attached
                          </p>
                          <p className="text-xs text-stone truncate mt-0.5">{screenshotName || 'payment-proof.webp'}</p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            <label
                              htmlFor="payment-screenshot-upload"
                              className="text-[11px] uppercase tracking-wider px-2.5 py-1 border border-hairline hover:border-ink cursor-pointer"
                            >
                              Replace
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentScreenshot('');
                                setScreenshotName('');
                              }}
                              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider px-2.5 py-1 border border-hairline hover:border-oxblood text-oxblood"
                            >
                              <X size={11} /> Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Notes */}
            <div>
              <label className="text-xs text-stone mb-1 block">Order Notes (optional)</label>
              <textarea
                value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                rows={3}
                className="w-full border-b border-hairline py-3 text-sm outline-none focus:border-oxblood transition-colors resize-none"
                placeholder="Any special instructions..."
              />
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-5">
            <div className="bg-parchment border border-hairline p-6 lg:p-8 sticky top-32">
              <h2 className="text-[11px] uppercase tracking-[0.18em] font-medium mb-6">Order Summary</h2>
              
              <div className="space-y-4 mb-6">
                {cart.map(item => (
                  <div key={`${item.product.id}-${item.size}-${item.color}`} className="flex gap-3">
                    <div className="w-14 h-18 bg-ivory shrink-0 overflow-hidden">
                      <img src={item.product.images[0]} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm">{item.product.title}</p>
                      <p className="text-xs text-stone">
                        {[item.color, item.size, `Qty ${item.quantity}`].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <span className="text-sm tabular-nums">Rs. {(item.product.price * item.quantity).toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-hairline pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-stone">Subtotal</span>
                  <span className="tabular-nums">Rs. {subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-stone">Shipping</span>
                  <span className="tabular-nums">{shipping === 0 ? 'Free' : `Rs. ${shipping.toLocaleString()}`}</span>
                </div>
                <div className="border-t border-hairline pt-2 flex justify-between">
                  <span className="font-medium">Total</span>
                  <span className="font-medium text-lg tabular-nums">Rs. {total.toLocaleString()}</span>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-4 p-3 bg-oxblood/10 border border-oxblood/30 text-oxblood text-xs flex items-start gap-2"
                >
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={submitting || uploadingProof}
                className="w-full mt-5 bg-oxblood text-ivory py-4 min-h-[48px] text-[11px] uppercase tracking-[0.18em] font-medium hover:bg-ink transition-smooth disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Lock size={14} />{' '}
                {submitting
                  ? 'Placing Order...'
                  : form.paymentMethod === 'bank_transfer'
                    ? 'Submit Order & Proof'
                    : 'Place Order'}
              </button>

              <p className="text-[10px] text-stone text-center mt-4">
                By placing your order, you agree to our Terms of Service and Privacy Policy.
              </p>

              {form.paymentMethod === 'cod' && (
                <div className="mt-4 p-3 bg-ivory border border-hairline">
                  <p className="text-xs text-stone flex items-center gap-2">
                    <Phone size={12} /> COD orders will be confirmed via WhatsApp before dispatch.
                  </p>
                </div>
              )}

              {form.paymentMethod === 'bank_transfer' && (
                <div className="mt-4 p-3 bg-ivory border border-hairline">
                  <p className="text-xs text-stone flex items-center gap-2">
                    <Clock size={12} /> Bank transfer screenshots are verified by our team before dispatch.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
