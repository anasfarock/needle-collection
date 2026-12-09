import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { BankDetails, useStore } from '../../data/store';
import { AlertCircle, Building2, Check, ExternalLink, Save } from 'lucide-react';

interface BankDetailsFormProps {
  value?: BankDetails;
  onChange?: (next: BankDetails) => void;
  onNotify?: (type: 'success' | 'error', text: string) => void;
}

/**
 * Reusable Admin form + live checkout preview for editing store Bank Transfer account details.
 */
export function BankDetailsForm({ value, onChange, onNotify }: BankDetailsFormProps) {
  const { siteContent, updateSiteContent } = useStore();
  const [internalDraft, setInternalDraft] = useState<BankDetails>(siteContent.bankDetails);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const uid = useId();

  useEffect(() => {
    setInternalDraft(siteContent.bankDetails);
  }, [siteContent.bankDetails]);

  const draft = value ?? internalDraft;

  const setDraft = (updater: (prev: BankDetails) => BankDetails) => {
    const next = updater(draft);
    if (onChange) {
      onChange(next);
    } else {
      setInternalDraft(next);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const payload: BankDetails = {
      bankName: draft.bankName.trim(),
      accountTitle: draft.accountTitle.trim(),
      accountNumber: draft.accountNumber.trim(),
      iban: draft.iban.trim(),
      instructions: draft.instructions.trim(),
    };

    if (!payload.bankName || !payload.accountTitle || !payload.accountNumber) {
      const msg = 'Bank Name, Account Title, and Account Number are required.';
      setNotice({ type: 'error', text: msg });
      onNotify?.('error', msg);
      return;
    }

    setSaving(true);
    const res = await updateSiteContent({ bankDetails: payload });
    setSaving(false);

    if (res.ok) {
      const msg = 'Bank transfer payment details updated and live at checkout.';
      setNotice({ type: 'success', text: msg });
      onNotify?.('success', msg);
    } else {
      const msg = res.error || 'Failed to save bank account details.';
      setNotice({ type: 'error', text: msg });
      onNotify?.('error', msg);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-8 bg-ivory border border-hairline p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-hairline">
          <div>
            <h2 className="text-base font-medium flex items-center gap-2">
              <Building2 size={16} className="text-oxblood" /> Bank Transfer Account Details
            </h2>
            <p className="text-xs text-stone mt-0.5">
              Displayed to customers at checkout when they select Bank Transfer and upload a payment screenshot.
            </p>
          </div>
          <Link
            to="/checkout"
            className="inline-flex items-center gap-1.5 text-xs text-oxblood hover:underline"
          >
            Preview Checkout <ExternalLink size={12} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${uid}-bank-name`}
              className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block"
            >
              Bank Name *
            </label>
            <input
              id={`${uid}-bank-name`}
              type="text"
              required
              value={draft.bankName}
              onChange={e => setDraft(prev => ({ ...prev, bankName: e.target.value }))}
              placeholder="e.g. Meezan Bank"
              className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
            />
          </div>
          <div>
            <label
              htmlFor={`${uid}-account-title`}
              className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block"
            >
              Account Title *
            </label>
            <input
              id={`${uid}-account-title`}
              type="text"
              required
              value={draft.accountTitle}
              onChange={e => setDraft(prev => ({ ...prev, accountTitle: e.target.value }))}
              placeholder="e.g. Needle Collection"
              className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
            />
          </div>
          <div>
            <label
              htmlFor={`${uid}-account-number`}
              className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block"
            >
              Account Number *
            </label>
            <input
              id={`${uid}-account-number`}
              type="text"
              required
              value={draft.accountNumber}
              onChange={e => setDraft(prev => ({ ...prev, accountNumber: e.target.value }))}
              placeholder="e.g. 0281-0108492014"
              className="w-full border border-hairline px-3 py-2.5 text-sm font-mono outline-none focus:border-oxblood"
            />
          </div>
          <div>
            <label
              htmlFor={`${uid}-iban`}
              className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block"
            >
              IBAN (Optional)
            </label>
            <input
              id={`${uid}-iban`}
              type="text"
              value={draft.iban}
              onChange={e => setDraft(prev => ({ ...prev, iban: e.target.value }))}
              placeholder="e.g. PK42MEZN0002810108492014"
              className="w-full border border-hairline px-3 py-2.5 text-sm font-mono outline-none focus:border-oxblood"
            />
          </div>
          <div className="md:col-span-2">
            <label
              htmlFor={`${uid}-instructions`}
              className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block"
            >
              Transfer Instructions for Buyers
            </label>
            <textarea
              id={`${uid}-instructions`}
              rows={2}
              value={draft.instructions}
              onChange={e => setDraft(prev => ({ ...prev, instructions: e.target.value }))}
              placeholder="Instructions shown above the payment screenshot upload field..."
              className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood resize-none"
            />
          </div>
        </div>

        {notice && !onNotify && (
          <div
            role="status"
            className={`p-3.5 border flex items-center gap-2 text-sm ${
              notice.type === 'success'
                ? 'bg-sage/10 border-sage/30 text-sage'
                : 'bg-terracotta/10 border-terracotta/30 text-terracotta'
            }`}
          >
            {notice.type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
            <span>{notice.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 bg-oxblood text-ivory px-6 py-3 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors disabled:opacity-60"
        >
          <Save size={14} /> {saving ? 'Saving...' : 'Save Payment Details'}
        </button>
      </form>

      {/* Live Checkout Preview */}
      <div className="lg:col-span-4 bg-parchment border border-hairline p-6 space-y-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-stone">
          Live Checkout Preview
        </p>
        <div className="bg-ivory border border-hairline p-5 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-hairline">
            <span className="text-xs uppercase tracking-[0.14em] font-medium text-ink">
              Bank Transfer
            </span>
            <span className="text-[11px] font-medium text-oxblood bg-oxblood/10 px-2 py-0.5 tabular-nums">
              Rs. 12,500
            </span>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Bank Name</p>
            <p className="font-medium text-ink">{draft.bankName || '—'}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Account Title</p>
            <p className="font-medium text-ink">{draft.accountTitle || '—'}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Account Number</p>
            <p className="font-mono text-xs font-medium text-ink">{draft.accountNumber || '—'}</p>
          </div>
          {draft.iban && (
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-stone">IBAN</p>
              <p className="font-mono text-xs text-ink break-all">{draft.iban}</p>
            </div>
          )}
          {draft.instructions && (
            <p className="text-xs text-stone leading-relaxed pt-2 border-t border-hairline">
              {draft.instructions}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
