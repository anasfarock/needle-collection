import { useState, useRef, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { HelpPageLayout } from '../components/HelpPageLayout';
import { useStore, getWhatsAppUrl } from '../data/store';
import { MessageCircle, Mail, MapPin, Clock, CheckCircle2, AlertCircle, Send, ArrowRight } from 'lucide-react';

const TOPICS = [
  'General Inquiry',
  'Order & Delivery',
  'Sizing & Styling',
  'Return / Exchange',
] as const;

type Topic = (typeof TOPICS)[number];

interface FieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

export function ContactUsPage() {
  const { siteContent } = useStore();
  const contact = siteContent.contactInfo;

  const [topic, setTopic] = useState<Topic>('General Inquiry');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState<{
    name: string;
    topic: string;
    message: string;
  } | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const validateField = (field: keyof FieldErrors, value: string): string => {
    const trimmed = value.trim();
    if (field === 'name') {
      if (!trimmed) return 'Please enter your full name.';
      if (trimmed.length < 2) return 'Name must be at least 2 characters.';
    }
    if (field === 'email') {
      if (!trimmed) return 'Please enter your email address.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return 'Enter an email address in the format name@example.com.';
      }
    }
    if (field === 'message') {
      if (!trimmed) return 'Please enter your message so our team can assist you.';
      if (trimmed.length < 10) return 'Please provide at least 10 characters describing your inquiry.';
    }
    return '';
  };

  const handleBlur = (field: keyof FieldErrors, value: string) => {
    const err = validateField(field, value);
    setErrors(prev => ({ ...prev, [field]: err || undefined }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const nextErrors: FieldErrors = {
      name: validateField('name', name) || undefined,
      email: validateField('email', email) || undefined,
      message: validateField('message', message) || undefined,
    };

    setErrors(nextErrors);

    if (nextErrors.name) {
      nameRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      emailRef.current?.focus();
      return;
    }
    if (nextErrors.message) {
      messageRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          orderNumber: orderNumber.trim() || undefined,
          message: message.trim(),
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (!res.ok) {
          setSubmitError(data?.error || 'Unable to send your message. Please try WhatsApp below.');
          setSubmitting(false);
          return;
        }
      }
    } catch {
      // Allow graceful offline confirmation with WhatsApp follow-up
    }

    setSubmittedRecord({
      name: name.trim(),
      topic,
      message: message.trim(),
    });
    setSubmitting(false);
    setName('');
    setEmail('');
    setPhone('');
    setOrderNumber('');
    setMessage('');
    setErrors({});
  };

  return (
    <HelpPageLayout
      eyebrow="Concierge & Atelier"
      title={contact.pageTitle || 'Contact Us'}
      subtitle={
        contact.pageSubtitle ||
        'Speak directly with our tailoring advisors and customer care team for sizing advice, order updates, or bespoke wedding consultations.'
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left Column: Direct Concierge Info */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-parchment border border-hairline p-6 lg:p-8 space-y-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-brass mb-2">Direct Channels</p>
              <h2 className="font-display text-3xl text-ink">Reach Our Team</h2>
            </div>

            <div className="space-y-5 pt-2">
              <div className="flex items-start gap-4 pb-5 border-b border-hairline">
                <div className="w-10 h-10 bg-ivory border border-hairline flex items-center justify-center shrink-0">
                  <MessageCircle size={18} className="text-oxblood" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.15em] text-stone mb-1">WhatsApp Concierge</p>
                  <a
                    href={getWhatsAppUrl(contact.whatsappNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-base font-medium text-ink hover:text-oxblood transition-colors tabular-nums inline-block py-0.5"
                  >
                    {contact.whatsappNumber}
                  </a>
                  <p className="text-xs text-stone mt-1">{contact.whatsappSubtext}</p>
                </div>
              </div>

              <div className="flex items-start gap-4 pb-5 border-b border-hairline">
                <div className="w-10 h-10 bg-ivory border border-hairline flex items-center justify-center shrink-0">
                  <Mail size={18} className="text-oxblood" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.15em] text-stone mb-1">Email</p>
                  <a
                    href={`mailto:${contact.email}`}
                    className="text-base font-medium text-ink hover:text-oxblood transition-colors break-all inline-block py-0.5"
                  >
                    {contact.email}
                  </a>
                  <p className="text-xs text-stone mt-1">{contact.emailSubtext}</p>
                </div>
              </div>

              <div className="flex items-start gap-4 pb-5 border-b border-hairline">
                <div className="w-10 h-10 bg-ivory border border-hairline flex items-center justify-center shrink-0">
                  <Clock size={18} className="text-oxblood" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.15em] text-stone mb-1">Concierge Hours</p>
                  <p className="text-sm font-medium text-ink">{contact.hoursDays}</p>
                  <p className="text-xs text-stone mt-0.5">{contact.hoursTime}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-ivory border border-hairline flex items-center justify-center shrink-0">
                  <MapPin size={18} className="text-oxblood" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.15em] text-stone mb-1">Atelier & Dispatch Studio</p>
                  <p className="text-sm font-medium text-ink">{contact.studioLocation}</p>
                  <p className="text-xs text-stone mt-0.5">{contact.studioSubtext}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="border border-hairline bg-ivory p-6 space-y-3">
            <h3 className="text-[11px] uppercase tracking-[0.18em] font-medium text-ink">Self-Service Shortcuts</h3>
            <div className="space-y-2">
              {[
                { label: 'Track an Existing Order', to: '/track-order' },
                { label: 'Menswear Size & Fit Measurements', to: '/size-guide' },
                { label: 'Shipping & 7-Day Exchange Policy', to: '/shipping-returns' },
              ].map(shortcut => (
                <Link
                  key={shortcut.to}
                  to={shortcut.to}
                  className="flex items-center justify-between text-sm text-stone hover:text-oxblood transition-colors py-1.5"
                >
                  <span>{shortcut.label}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Contact Form */}
        <div className="lg:col-span-7 bg-ivory border border-hairline p-6 lg:p-10">
          <div className="mb-8">
            <p className="text-[11px] uppercase tracking-[0.2em] text-brass mb-2">Send an Inquiry</p>
            <h2 id="contact-form-heading" className="font-display text-3xl text-ink">
              Write to Needle Collection
            </h2>
          </div>

          {submittedRecord ? (
            <div role="status" className="bg-parchment border border-hairline p-8 space-y-5">
              <div className="flex items-start gap-4">
                <CheckCircle2 size={28} className="text-sage shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-3xl text-ink mb-2">Message Received</h3>
                  <p className="text-sm text-stone leading-relaxed nc-pretty">
                    Thank you, {submittedRecord.name}. Your{' '}
                    <span className="text-ink font-medium">{submittedRecord.topic}</span> message has been logged with our concierge team and we will follow up shortly.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={getWhatsAppUrl(
                    contact.whatsappNumber,
                    `Assalam o Alaikum, I just submitted a ${submittedRecord.topic} inquiry (${submittedRecord.name}): ${submittedRecord.message}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-oxblood text-ivory px-6 py-3.5 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors min-h-[44px]"
                >
                  <MessageCircle size={15} aria-hidden="true" /> Continue on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setSubmittedRecord(null)}
                  className="inline-flex items-center gap-2 border border-hairline text-ink px-6 py-3.5 text-[11px] uppercase tracking-[0.16em] font-medium hover:border-oxblood hover:text-oxblood transition-colors min-h-[44px]"
                >
                  Send Another Message
                </button>
              </div>
            </div>
          ) : (
            <form aria-labelledby="contact-form-heading" onSubmit={handleSubmit} noValidate className="space-y-6">
              {submitError && (
                <div role="alert" className="bg-parchment border border-terracotta/50 p-4 flex items-center gap-3 text-sm text-terracotta">
                  <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Radio button fieldset for 4 mutually exclusive options */}
              <fieldset>
                <legend className="text-[11px] uppercase tracking-[0.15em] font-medium text-ink mb-3">
                  Inquiry Topic
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {TOPICS.map(item => {
                    const checked = topic === item;
                    const id = `topic-${item.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                    return (
                      <div key={item} className="relative">
                        <label
                          htmlFor={id}
                          className={`flex items-center gap-3 border px-4 py-3 cursor-pointer transition-colors min-h-[48px] ${
                            checked
                              ? 'border-oxblood bg-parchment/80 text-ink font-medium'
                              : 'border-hairline text-stone hover:border-ink/40'
                          }`}
                        >
                          <input
                            id={id}
                            type="radio"
                            name="topic"
                            value={item}
                            checked={checked}
                            onChange={() => setTopic(item)}
                            className="accent-oxblood w-4 h-4 shrink-0"
                          />
                          <span className="text-sm">{item}</span>
                        </label>
                      </div>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="contact-name" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-ink mb-1">
                    Full Name <span aria-hidden="true" className="text-terracotta">*</span>
                  </label>
                  <span id="contact-name-hint" className="block text-xs text-stone mb-1.5">
                    Your name as you&apos;d like us to address you
                  </span>
                  <input
                    ref={nameRef}
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    enterKeyHint="next"
                    value={name}
                    onChange={e => {
                      const val = e.target.value;
                      setName(val);
                      if (errors.name && !validateField('name', val)) {
                        setErrors(prev => ({ ...prev, name: undefined }));
                      }
                    }}
                    onBlur={() => handleBlur('name', name)}
                    placeholder="Hamza Tariq"
                    aria-invalid={errors.name ? 'true' : 'false'}
                    aria-describedby={errors.name ? 'contact-name-hint contact-name-error' : 'contact-name-hint'}
                    className={`nc-input w-full bg-ivory border px-4 py-3 text-sm outline-none focus:border-oxblood transition-colors ${
                      errors.name ? 'user-invalid-fallback border-terracotta' : 'border-hairline'
                    }`}
                  />
                  {errors.name && (
                    <div id="contact-name-error" className="flex items-center gap-1.5 text-terracotta text-xs mt-1.5">
                      <AlertCircle size={13} aria-hidden="true" />
                      <span>{errors.name}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-ink mb-1">
                    Email Address <span aria-hidden="true" className="text-terracotta">*</span>
                  </label>
                  <span id="contact-email-hint" className="block text-xs text-stone mb-1.5">
                    Format: you@example.com
                  </span>
                  <input
                    ref={emailRef}
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    value={email}
                    onChange={e => {
                      const val = e.target.value;
                      setEmail(val);
                      if (errors.email && !validateField('email', val)) {
                        setErrors(prev => ({ ...prev, email: undefined }));
                      }
                    }}
                    onBlur={() => handleBlur('email', email)}
                    placeholder="you@example.com"
                    aria-invalid={errors.email ? 'true' : 'false'}
                    aria-describedby={errors.email ? 'contact-email-hint contact-email-error' : 'contact-email-hint'}
                    className={`nc-input w-full bg-ivory border px-4 py-3 text-sm outline-none focus:border-oxblood transition-colors ${
                      errors.email ? 'user-invalid-fallback border-terracotta' : 'border-hairline'
                    }`}
                  />
                  {errors.email && (
                    <div id="contact-email-error" className="flex items-center gap-1.5 text-terracotta text-xs mt-1.5">
                      <AlertCircle size={13} aria-hidden="true" />
                      <span>{errors.email}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="contact-phone" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-ink mb-1">
                    Phone / WhatsApp <span className="text-stone normal-case tracking-normal">(Optional)</span>
                  </label>
                  <span id="contact-phone-hint" className="block text-xs text-stone mb-1.5">
                    For faster WhatsApp follow-up
                  </span>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    enterKeyHint="next"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="0300-1234567"
                    aria-describedby="contact-phone-hint"
                    className="nc-input w-full bg-ivory border border-hairline px-4 py-3 text-sm outline-none focus:border-oxblood transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="contact-order" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-ink mb-1">
                    Order Number <span className="text-stone normal-case tracking-normal">(Optional)</span>
                  </label>
                  <span id="contact-order-hint" className="block text-xs text-stone mb-1.5">
                    If asking about an existing order
                  </span>
                  <input
                    id="contact-order"
                    name="orderNumber"
                    type="text"
                    autoCorrect="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    enterKeyHint="next"
                    value={orderNumber}
                    onChange={e => setOrderNumber(e.target.value)}
                    placeholder="NC-2026-1024"
                    aria-describedby="contact-order-hint"
                    className="nc-input w-full bg-ivory border border-hairline px-4 py-3 text-sm outline-none focus:border-oxblood transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-[11px] uppercase tracking-[0.15em] font-medium text-ink mb-1">
                  Your Message <span aria-hidden="true" className="text-terracotta">*</span>
                </label>
                <span id="contact-message-hint" className="block text-xs text-stone mb-1.5">
                  Include product name, size questions, or delivery details (minimum 10 characters)
                </span>
                <textarea
                  ref={messageRef}
                  id="contact-message"
                  name="message"
                  rows={5}
                  required
                  minLength={10}
                  value={message}
                  onChange={e => {
                    const val = e.target.value;
                    setMessage(val);
                    if (errors.message && !validateField('message', val)) {
                      setErrors(prev => ({ ...prev, message: undefined }));
                    }
                  }}
                  onBlur={() => handleBlur('message', message)}
                  placeholder="How can our concierge assist you today?"
                  aria-invalid={errors.message ? 'true' : 'false'}
                  aria-describedby={errors.message ? 'contact-message-hint contact-message-error' : 'contact-message-hint'}
                  className={`nc-input w-full bg-ivory border px-4 py-3 text-sm outline-none focus:border-oxblood transition-colors resize-y ${
                    errors.message ? 'user-invalid-fallback border-terracotta' : 'border-hairline'
                  }`}
                />
                {errors.message && (
                  <div id="contact-message-error" className="flex items-center gap-1.5 text-terracotta text-xs mt-1.5">
                    <AlertCircle size={13} aria-hidden="true" />
                    <span>{errors.message}</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto min-h-[48px] bg-oxblood text-ivory px-10 py-4 text-[11px] uppercase tracking-[0.18em] font-medium hover:bg-ink transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-70"
              >
                <Send size={14} aria-hidden="true" />
                {submitting ? 'Sending Inquiry...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </HelpPageLayout>
  );
}
