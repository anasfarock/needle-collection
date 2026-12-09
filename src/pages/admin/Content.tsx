import { useState, useEffect, useId, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  useStore,
  ContentBlock,
  BannerItem,
  FaqItem,
  ContactInfo,
  BankDetails,
  ContactInquiry,
  StoreCategory,
  CategoryChildLink,
  getWhatsAppUrl,
} from '../../data/store';
import {
  Save,
  Eye,
  EyeOff,
  Plus,
  GripVertical,
  Image as ImageIcon,
  Type,
  Layout,
  ChevronDown,
  ChevronUp,
  Trash2,
  Pencil,
  Check,
  AlertCircle,
  ExternalLink,
  MessageCircle,
  Mail,
  CheckCircle2,
  X,
  Upload,
  Building2,
} from 'lucide-react';

const PRESET_IMAGES = [
  { label: 'Kurta Tile (/images/img-kurta.jfif)', value: '/images/img-kurta.jfif' },
  { label: 'Shalwar Kameez Tile (/images/img-qameez.jfif)', value: '/images/img-qameez.jfif' },
  { label: 'Waistcoat Tile (/images/img-waistcoat.jfif)', value: '/images/img-waistcoat.jfif' },
  { label: 'Sherwani Tile (/images/img-sherwani.jfif)', value: '/images/img-sherwani.jfif' },
  { label: 'Essentials Kurta (/images/ess-kurta.jfif)', value: '/images/ess-kurta.jfif' },
  { label: 'Essentials Qameez (/images/ess-qameez.jfif)', value: '/images/ess-qameez.jfif' },
  { label: 'Essentials Waistcoat (/images/ess-waistcoats.jfif)', value: '/images/ess-waistcoats.jfif' },
  { label: 'Essentials Sherwani (/images/ess-sherwani.jfif)', value: '/images/ess-sherwani.jfif' },
  { label: 'Hero Kurta Banner (/images/hero-kurta.jfif)', value: '/images/hero-kurta.jfif' },
  { label: 'Hero Qameez Banner (/images/hero-shalwarqameez.jfif)', value: '/images/hero-shalwarqameez.jfif' },
  { label: 'Hero Waistcoat Banner (/images/hero-waistcoat.jfif)', value: '/images/hero-waistcoat.jfif' },
  { label: 'Hero Sherwani Banner (/images/hero-sherwani.jfif)', value: '/images/hero-sherwani.jfif' },
  { label: 'Hero Default (/images/hero.jfif)', value: '/images/hero.jfif' },
];

async function compressAndUploadImage(file: File): Promise<string> {
  const compressedDataUrl: string = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxWidth = 1200;
        const maxHeight = 1200;
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webpDataUrl = canvas.toDataURL('image/webp', 0.8);
        resolve(webpDataUrl.startsWith('data:image/webp') ? webpDataUrl : canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });

  try {
    const token = localStorage.getItem('nc_admin_token');
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ dataUrl: compressedDataUrl }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.url) return data.url;
    }
  } catch {
    // Use compressedDataUrl fallback
  }
  return compressedDataUrl;
}

const EMPTY_CATEGORY_FORM: Omit<StoreCategory, 'id'> = {
  name: '',
  navLabel: '',
  homeTitle: '',
  tagline: '',
  cardImage: '/images/img-kurta.jfif',
  heroImage: '/images/hero.jfif',
  essentialTitle: '',
  essentialDesc: '',
  essentialImage: '/images/ess-kurta.jfif',
  showInHeader: true,
  showInFooter: true,
  showOnHome: true,
  showInEssentials: false,
  subLinks: [],
};

const EMPTY_FAQ_FORM = {
  category: 'Orders & Payments',
  question: '',
  answer: '',
  linkLabel: '',
  linkUrl: '',
};

type AdminTab = 'homepage' | 'categories' | 'banners' | 'faqs' | 'contact' | 'pages';

export function AdminContent() {
  const { siteContent, updateSiteContent } = useStore();
  const [blocks, setBlocks] = useState<ContentBlock[]>(siteContent.blocks);
  const [banners, setBanners] = useState<BannerItem[]>(siteContent.banners);
  const [faqs, setFaqs] = useState<FaqItem[]>(siteContent.faqs);
  const [contactInfo, setContactInfo] = useState<ContactInfo>(siteContent.contactInfo);
  const [bankDetails, setBankDetails] = useState<BankDetails>(siteContent.bankDetails);
  const [categories, setCategories] = useState<StoreCategory[]>(siteContent.categories);

  const [editingBlock, setEditingBlock] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('homepage');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Banner draft
  const [newBannerText, setNewBannerText] = useState('');

  // FAQ form state
  const [faqForm, setFaqForm] = useState(EMPTY_FAQ_FORM);
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqFilterCategory, setFaqFilterCategory] = useState<string>('all');
  const [faqSaving, setFaqSaving] = useState(false);
  const categoryListId = useId();

  // Inquiries state
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);

  // Categories form state
  const [categoryForm, setCategoryForm] = useState<Omit<StoreCategory, 'id'>>(EMPTY_CATEGORY_FORM);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catSaving, setCatSaving] = useState(false);
  const [catUploadingField, setCatUploadingField] = useState<'cardImage' | 'heroImage' | 'essentialImage' | null>(null);
  const [subLinkLabelDraft, setSubLinkLabelDraft] = useState('');
  const [subLinkPathDraft, setSubLinkPathDraft] = useState('');

  useEffect(() => {
    setBlocks(siteContent.blocks);
    setBanners(siteContent.banners);
    setFaqs(siteContent.faqs);
    setContactInfo(siteContent.contactInfo);
    setBankDetails(siteContent.bankDetails);
    setCategories(siteContent.categories);
  }, [siteContent]);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback(prev => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  const fetchInquiries = useCallback(async () => {
    const token = localStorage.getItem('nc_admin_token');
    if (!token) return;
    setInquiriesLoading(true);
    try {
      const res = await fetch('/api/contact', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data?.inquiries)) {
          setInquiries(data.inquiries);
        }
      }
    } catch {
      // Ignore if endpoint unreachable
    } finally {
      setInquiriesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'contact') {
      fetchInquiries();
    }
  }, [activeTab, fetchInquiries]);

  // Homepage builder handlers
  const toggleVisibility = (id: string) => {
    setBlocks(prev => prev.map(b => (b.id === id ? { ...b, visible: !b.visible } : b)));
  };

  const updateBlockContent = (id: string, key: string, value: string) => {
    setBlocks(prev =>
      prev.map(b => (b.id === id ? { ...b, content: { ...b.content, [key]: value } } : b))
    );
  };

  const moveBlock = (id: string, direction: 'up' | 'down') => {
    setBlocks(prev => {
      const idx = prev.findIndex(b => b.id === id);
      if ((direction === 'up' && idx === 0) || (direction === 'down' && idx === prev.length - 1)) return prev;
      const newBlocks = [...prev];
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      [newBlocks[idx], newBlocks[swapIdx]] = [newBlocks[swapIdx], newBlocks[idx]];
      return newBlocks;
    });
  };

  // Banners handlers
  const toggleBanner = (id: string) => {
    setBanners(prev => prev.map(b => (b.id === id ? { ...b, active: !b.active } : b)));
  };

  const addBanner = () => {
    if (!newBannerText.trim()) return;
    setBanners(prev => [...prev, { id: `b${Date.now()}`, text: newBannerText.trim(), active: true }]);
    setNewBannerText('');
  };

  const removeBanner = (id: string) => {
    setBanners(prev => prev.filter(b => b.id !== id));
  };

  // FAQ CRUD handlers (persist immediately + keep in sync)
  const faqCategories = Array.from(new Set(faqs.map(f => f.category).filter(Boolean)));
  const filteredFaqs = faqs.filter(
    f => faqFilterCategory === 'all' || f.category === faqFilterCategory
  );

  const persistFaqs = async (nextFaqs: FaqItem[], successMsg: string) => {
    setFaqs(nextFaqs);
    setFaqSaving(true);
    const res = await updateSiteContent({ faqs: nextFaqs });
    setFaqSaving(false);
    if (res.ok) {
      showNotice('success', successMsg);
    } else {
      showNotice('error', res.error || 'Failed to save FAQ changes.');
    }
  };

  const handleFaqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const category = faqForm.category.trim() || 'General';
    const question = faqForm.question.trim();
    const answer = faqForm.answer.trim();
    if (!question || !answer) {
      showNotice('error', 'Please fill in both Question and Answer.');
      return;
    }

    const cleanItem: FaqItem = {
      id: editingFaqId || `faq-${Date.now()}`,
      category,
      question,
      answer,
      ...(faqForm.linkLabel.trim() && faqForm.linkUrl.trim()
        ? { linkLabel: faqForm.linkLabel.trim(), linkUrl: faqForm.linkUrl.trim() }
        : {}),
    };

    if (editingFaqId) {
      const nextFaqs = faqs.map(item => (item.id === editingFaqId ? cleanItem : item));
      setEditingFaqId(null);
      setFaqForm(EMPTY_FAQ_FORM);
      await persistFaqs(nextFaqs, 'FAQ item updated and published.');
    } else {
      const nextFaqs = [...faqs, cleanItem];
      setFaqForm({ ...EMPTY_FAQ_FORM, category });
      await persistFaqs(nextFaqs, 'New FAQ added and published.');
    }
  };

  const handleStartEditFaq = (item: FaqItem) => {
    setEditingFaqId(item.id);
    setFaqForm({
      category: item.category,
      question: item.question,
      answer: item.answer,
      linkLabel: item.linkLabel || '',
      linkUrl: item.linkUrl || '',
    });
  };

  const handleDeleteFaq = async (id: string) => {
    const nextFaqs = faqs.filter(item => item.id !== id);
    if (editingFaqId === id) {
      setEditingFaqId(null);
      setFaqForm(EMPTY_FAQ_FORM);
    }
    await persistFaqs(nextFaqs, 'FAQ item removed.');
  };

  const handleMoveFaq = async (id: string, direction: 'up' | 'down') => {
    const idx = faqs.findIndex(f => f.id === id);
    if (idx === -1) return;
    if ((direction === 'up' && idx === 0) || (direction === 'down' && idx === faqs.length - 1)) return;
    const nextFaqs = [...faqs];
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    [nextFaqs[idx], nextFaqs[swapIdx]] = [nextFaqs[swapIdx], nextFaqs[idx]];
    await persistFaqs(nextFaqs, 'FAQ order updated.');
  };

  // Contact Us handler
  const handleSaveContactInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateSiteContent({ contactInfo });
    setSaving(false);
    if (res.ok) {
      showNotice('success', 'Contact Us details saved and live across the storefront.');
    } else {
      showNotice('error', res.error || 'Failed to update Contact Us details.');
    }
  };

  const handleSaveBankDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateSiteContent({ bankDetails });
    setSaving(false);
    if (res.ok) {
      showNotice('success', 'Bank transfer account details updated for checkout.');
    } else {
      showNotice('error', res.error || 'Failed to save bank account details.');
    }
  };

  // Inquiry actions
  const handleToggleInquiryStatus = async (inq: ContactInquiry) => {
    const nextStatus = inq.status === 'resolved' ? 'new' : 'resolved';
    setInquiries(prev => prev.map(m => (m.id === inq.id ? { ...m, status: nextStatus } : m)));
    const token = localStorage.getItem('nc_admin_token');
    if (!token) return;
    try {
      await fetch(`/api/contact/${encodeURIComponent(inq.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch {
      // Non-blocking
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    setInquiries(prev => prev.filter(m => m.id !== id));
    const token = localStorage.getItem('nc_admin_token');
    if (!token) return;
    try {
      await fetch(`/api/contact/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Non-blocking
    }
  };

  // Categories CRUD handlers
  const persistCategories = async (nextCategories: StoreCategory[], successMsg: string) => {
    setCategories(nextCategories);
    setCatSaving(true);
    const res = await updateSiteContent({ categories: nextCategories });
    setCatSaving(false);
    if (res.ok) {
      showNotice('success', successMsg);
    } else {
      showNotice('error', res.error || 'Failed to save category changes.');
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = categoryForm.name.trim();
    const cleanNavLabel = (categoryForm.navLabel || cleanName).trim();
    if (!cleanName) {
      showNotice('error', 'Category Name is required (e.g., Kurta, Waistcoats).');
      return;
    }
    const duplicate = categories.some(
      c => c.id !== editingCategoryId && c.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      showNotice('error', `A category named "${cleanName}" already exists.`);
      return;
    }

    const nextCat: StoreCategory = {
      id: editingCategoryId || `cat-${Date.now()}`,
      name: cleanName,
      navLabel: cleanNavLabel,
      homeTitle: categoryForm.homeTitle?.trim() || cleanNavLabel,
      tagline: categoryForm.tagline.trim(),
      cardImage: categoryForm.cardImage.trim() || '/images/img-kurta.jfif',
      heroImage: categoryForm.heroImage.trim() || '/images/hero.jfif',
      essentialTitle: categoryForm.essentialTitle?.trim() || cleanNavLabel,
      essentialDesc: categoryForm.essentialDesc?.trim() || categoryForm.tagline.trim(),
      essentialImage: categoryForm.essentialImage?.trim() || categoryForm.cardImage.trim() || '/images/ess-kurta.jfif',
      showInHeader: Boolean(categoryForm.showInHeader),
      showInFooter: Boolean(categoryForm.showInFooter),
      showOnHome: Boolean(categoryForm.showOnHome),
      showInEssentials: Boolean(categoryForm.showInEssentials),
      subLinks: categoryForm.subLinks || [],
    };

    const nextCategories = editingCategoryId
      ? categories.map(c => (c.id === editingCategoryId ? nextCat : c))
      : [...categories, nextCat];

    setEditingCategoryId(null);
    setCategoryForm(EMPTY_CATEGORY_FORM);
    setSubLinkLabelDraft('');
    setSubLinkPathDraft('');
    await persistCategories(
      nextCategories,
      editingCategoryId ? 'Category updated across header, pages, and catalog.' : 'New category added across storefront.'
    );
  };

  const handleEditCategory = (cat: StoreCategory) => {
    setEditingCategoryId(cat.id);
    setCategoryForm({
      name: cat.name,
      navLabel: cat.navLabel,
      homeTitle: cat.homeTitle || cat.navLabel,
      tagline: cat.tagline || '',
      cardImage: cat.cardImage || '/images/img-kurta.jfif',
      heroImage: cat.heroImage || '/images/hero.jfif',
      essentialTitle: cat.essentialTitle || cat.navLabel,
      essentialDesc: cat.essentialDesc || '',
      essentialImage: cat.essentialImage || cat.cardImage || '/images/ess-kurta.jfif',
      showInHeader: Boolean(cat.showInHeader),
      showInFooter: Boolean(cat.showInFooter),
      showOnHome: Boolean(cat.showOnHome),
      showInEssentials: Boolean(cat.showInEssentials),
      subLinks: [...(cat.subLinks || [])],
    });
    setSubLinkLabelDraft('');
    setSubLinkPathDraft('');
  };

  const handleDeleteCategory = async (id: string) => {
    const nextCategories = categories.filter(c => c.id !== id);
    if (editingCategoryId === id) {
      setEditingCategoryId(null);
      setCategoryForm(EMPTY_CATEGORY_FORM);
    }
    await persistCategories(nextCategories, 'Category removed from navigation and storefront.');
  };

  const handleMoveCategory = async (id: string, direction: 'up' | 'down') => {
    const idx = categories.findIndex(c => c.id === id);
    if (idx === -1) return;
    if ((direction === 'up' && idx === 0) || (direction === 'down' && idx === categories.length - 1)) return;
    const next = [...categories];
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    await persistCategories(next, 'Category order updated.');
  };

  const handleAddSubLink = () => {
    const label = subLinkLabelDraft.trim();
    if (!label) return;
    const defaultTarget = `/collections/men?sub=${encodeURIComponent(categoryForm.name.trim() || label)}`;
    const nextLink: CategoryChildLink = {
      id: `sub-${Date.now()}`,
      label,
      path: subLinkPathDraft.trim() || defaultTarget,
    };
    setCategoryForm(prev => ({
      ...prev,
      subLinks: [...(prev.subLinks || []), nextLink],
    }));
    setSubLinkLabelDraft('');
    setSubLinkPathDraft('');
  };

  const handleRemoveSubLink = (id: string) => {
    setCategoryForm(prev => ({
      ...prev,
      subLinks: (prev.subLinks || []).filter(s => s.id !== id),
    }));
  };

  const handleCategoryImageUpload = async (
    field: 'cardImage' | 'heroImage' | 'essentialImage',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCatUploadingField(field);
    try {
      const url = await compressAndUploadImage(file);
      setCategoryForm(prev => ({ ...prev, [field]: url }));
    } catch (err: any) {
      showNotice('error', err?.message || 'Failed to upload image.');
    } finally {
      setCatUploadingField(null);
    }
  };

  // Global Save button
  const handleSave = async () => {
    setSaving(true);
    const res = await updateSiteContent({ blocks, banners, faqs, contactInfo, bankDetails, categories });
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      showNotice('success', 'All content settings saved.');
      setTimeout(() => setSaved(false), 2000);
    } else {
      showNotice('error', res.error || 'Failed to save changes.');
    }
  };

  const blockTypeIcons: Record<string, any> = {
    hero: ImageIcon,
    collection_grid: Layout,
    product_carousel: Layout,
    editorial: Type,
    usp_strip: Layout,
    newsletter: Type,
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl mb-1">Content Manager</h1>
          <p className="text-sm text-stone">
            Manage homepage sections, announcements, FAQs, and Contact Us details
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className={`flex items-center gap-2 px-5 py-3 text-[11px] uppercase tracking-[0.15em] font-medium transition-smooth ${saved ? 'bg-sage text-ivory' : 'bg-oxblood text-ivory hover:bg-ink'
            }`}
        >
          <Save size={14} /> {saving ? 'Saving...' : saved ? 'Saved!' : 'Save All Changes'}
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mb-6 p-3.5 border flex items-center gap-2.5 text-sm ${feedback.type === 'success'
            ? 'bg-sage/10 border-sage/30 text-sage'
            : 'bg-terracotta/10 border-terracotta/30 text-terracotta'
            }`}
        >
          {feedback.type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Single-row scrollable Tabs */}
      <div
        role="tablist"
        aria-label="Content sections"
        className="flex overflow-x-auto gap-1 mb-8 border-b border-hairline"
      >
        {(
          [
            { id: 'homepage', label: 'Homepage Builder' },
            { id: 'categories', label: `Categories (${categories.length})` },
            { id: 'banners', label: 'Banners' },
            { id: 'faqs', label: `FAQs (${faqs.length})` },
            { id: 'contact', label: 'Contact & Bank' },
            { id: 'pages', label: 'Help Pages' },
          ] as const
        ).map(tab => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 px-5 py-3 text-[11px] uppercase tracking-[0.15em] transition-colors relative border-b-2 -mb-px ${isSelected
                ? 'border-oxblood text-oxblood font-medium'
                : 'border-transparent text-stone hover:text-ink'
                }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Homepage Builder */}
      {activeTab === 'homepage' && (
        <div role="tabpanel" aria-labelledby="tab-homepage" className="space-y-6">
          {blocks.some(b => !b.visible) && (
            <div className="bg-parchment border border-terracotta/40 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-sm text-ink">
                <AlertCircle size={18} className="text-terracotta shrink-0" />
                <span>
                  {blocks.filter(b => !b.visible).length} homepage section(s) are currently <strong>Hidden</strong> on your live storefront (
                  {blocks.filter(b => !b.visible).map(b => b.title).join(', ')}).
                </span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const restored = blocks.map(b => ({ ...b, visible: true }));
                  setBlocks(restored);
                  setSaving(true);
                  const res = await updateSiteContent({ blocks: restored });
                  setSaving(false);
                  if (res.ok) {
                    showNotice('success', 'All homepage sections restored to Visible and published.');
                  } else {
                    showNotice('error', res.error || 'Failed to restore sections.');
                  }
                }}
                className="px-4 py-2 bg-oxblood text-ivory text-[11px] uppercase tracking-[0.15em] font-medium hover:bg-ink transition-colors"
              >
                Show All Sections & Save
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Block List */}
          <div className="lg:col-span-1">
            <div className="bg-ivory border border-hairline">
              <div className="p-4 border-b border-hairline flex items-center justify-between">
                <h2 className="text-sm font-medium">Homepage Sections</h2>
              </div>
              <div className="divide-y divide-hairline">
                {blocks.map((block, i) => {
                  const Icon = blockTypeIcons[block.type] || Layout;
                  return (
                    <div
                      key={block.id}
                      onClick={() => setEditingBlock(block.id)}
                      className={`p-3 flex items-center gap-3 cursor-pointer transition-colors ${editingBlock === block.id ? 'bg-parchment' : 'hover:bg-parchment/50'
                        }`}
                    >
                      <GripVertical size={14} className="text-stone/40 shrink-0" />
                      <Icon size={16} className="text-stone shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{block.title}</p>
                        <p className="text-[10px] text-stone capitalize">{block.type.replace('_', ' ')}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            moveBlock(block.id, 'up');
                          }}
                          className="p-1 hover:bg-ivory transition-colors"
                          disabled={i === 0}
                          title="Move up"
                        >
                          <ChevronUp size={12} className={i === 0 ? 'text-stone/20' : 'text-stone'} />
                        </button>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            moveBlock(block.id, 'down');
                          }}
                          className="p-1 hover:bg-ivory transition-colors"
                          disabled={i === blocks.length - 1}
                          title="Move down"
                        >
                          <ChevronDown size={12} className={i === blocks.length - 1 ? 'text-stone/20' : 'text-stone'} />
                        </button>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            toggleVisibility(block.id);
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] uppercase tracking-wider border transition-colors ${
                            block.visible
                              ? 'border-sage/30 text-sage bg-sage/10 hover:bg-sage/20'
                              : 'border-terracotta/40 text-terracotta bg-terracotta/10 hover:bg-terracotta/20'
                          }`}
                          title={block.visible ? 'Click to hide section' : 'Click to show section'}
                        >
                          {block.visible ? <Eye size={11} /> : <EyeOff size={11} />}
                          <span>{block.visible ? 'Visible' : 'Hidden'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Block Editor */}
          <div className="lg:col-span-2">
            {editingBlock ? (
              <div className="bg-ivory border border-hairline">
                {(() => {
                  const block = blocks.find(b => b.id === editingBlock);
                  if (!block) return null;
                  return (
                    <div className="p-6">
                      <h2 className="text-lg font-medium mb-1">{block.title}</h2>
                      <p className="text-xs text-stone mb-6 capitalize">{block.type.replace('_', ' ')} Section</p>

                      <div className="space-y-4">
                        {Object.entries(block.content).map(([key, value]) => (
                          <div key={key}>
                            <label className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block capitalize">
                              {key.replace(/([A-Z])/g, ' $1').trim()}
                            </label>
                            {key === 'body' ? (
                              <textarea
                                value={value}
                                onChange={e => updateBlockContent(block.id, key, e.target.value)}
                                rows={4}
                                className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood resize-none"
                              />
                            ) : (
                              <input
                                value={value}
                                onChange={e => updateBlockContent(block.id, key, e.target.value)}
                                className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                              />
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="mt-6 p-4 bg-parchment border border-hairline">
                        <p className="text-[10px] uppercase tracking-[0.15em] text-stone mb-2">Live Preview</p>
                        <div className="bg-ivory p-4 border border-hairline">
                          {block.content.headline && (
                            <p className="font-display text-2xl mb-2">{block.content.headline}</p>
                          )}
                          {block.content.subtitle && (
                            <p className="text-xs text-stone uppercase tracking-[0.15em] mb-2">
                              {block.content.subtitle}
                            </p>
                          )}
                          {block.content.body && <p className="text-sm text-stone">{block.content.body}</p>}
                          {block.content.cta && (
                            <p className="text-xs text-oxblood mt-2 uppercase tracking-[0.15em]">
                              {block.content.cta} →
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="bg-ivory border border-hairline p-12 text-center">
                <Layout size={32} className="mx-auto text-stone/30 mb-4" />
                <p className="text-sm text-stone">Select a section to edit</p>
              </div>
            )}
          </div>
          </div>
        </div>
      )}

      {/* TAB 2: Categories & Menus Manager */}
      {activeTab === 'categories' && (
        <div role="tabpanel" aria-labelledby="tab-categories" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Category Add / Edit Form */}
          <div className="lg:col-span-5 bg-ivory border border-hairline p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-hairline">
              <div>
                <h2 className="text-base font-medium">
                  {editingCategoryId ? 'Edit Category' : 'Add New Category'}
                </h2>
                <p className="text-xs text-stone">
                  Updates header menus, footer links, homepage tiles, collection banners, and product styles.
                </p>
              </div>
              {editingCategoryId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategoryId(null);
                    setCategoryForm(EMPTY_CATEGORY_FORM);
                  }}
                  className="text-xs text-stone hover:text-ink inline-flex items-center gap-1"
                >
                  <X size={14} /> Cancel
                </button>
              )}
            </div>

            <form onSubmit={handleCategorySubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cat-name" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Category Key (Style Name) *
                  </label>
                  <input
                    id="cat-name"
                    type="text"
                    required
                    value={categoryForm.name}
                    onChange={e => setCategoryForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Kurta, Waistcoats"
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
                <div>
                  <label htmlFor="cat-nav-label" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Header & Footer Label *
                  </label>
                  <input
                    id="cat-nav-label"
                    type="text"
                    required
                    value={categoryForm.navLabel}
                    onChange={e => setCategoryForm(prev => ({ ...prev, navLabel: e.target.value }))}
                    placeholder="e.g. Kurtas"
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cat-home-title" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Homepage Card Heading
                  </label>
                  <input
                    id="cat-home-title"
                    type="text"
                    value={categoryForm.homeTitle || ''}
                    onChange={e => setCategoryForm(prev => ({ ...prev, homeTitle: e.target.value }))}
                    placeholder="Defaults to Display Label"
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
                <div>
                  <label htmlFor="cat-tagline" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Tagline / Subtitle
                  </label>
                  <input
                    id="cat-tagline"
                    type="text"
                    value={categoryForm.tagline}
                    onChange={e => setCategoryForm(prev => ({ ...prev, tagline: e.target.value }))}
                    placeholder="e.g. Egyptian Cotton · Wash & Wear"
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
              </div>

              {/* Visibility Placements */}
              <div className="border border-hairline p-3.5 bg-parchment/40 space-y-2.5">
                <p className="text-[10px] uppercase tracking-[0.15em] text-stone font-medium">
                  Storefront Placements
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={categoryForm.showInHeader}
                      onChange={e => setCategoryForm(prev => ({ ...prev, showInHeader: e.target.checked }))}
                      className="accent-oxblood w-3.5 h-3.5"
                    />
                    <span>Show in Header</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={categoryForm.showInFooter}
                      onChange={e => setCategoryForm(prev => ({ ...prev, showInFooter: e.target.checked }))}
                      className="accent-oxblood w-3.5 h-3.5"
                    />
                    <span>Show in Footer</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={categoryForm.showOnHome}
                      onChange={e => setCategoryForm(prev => ({ ...prev, showOnHome: e.target.checked }))}
                      className="accent-oxblood w-3.5 h-3.5"
                    />
                    <span>Homepage Category Tiles</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={categoryForm.showInEssentials}
                      onChange={e => setCategoryForm(prev => ({ ...prev, showInEssentials: e.target.checked }))}
                      className="accent-oxblood w-3.5 h-3.5"
                    />
                    <span>Homepage The Essentials</span>
                  </label>
                </div>
              </div>

              {/* Card Image */}
              <div>
                <label htmlFor="cat-card-img" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                  Homepage Card Image
                </label>
                <div className="flex gap-2">
                  <input
                    id="cat-card-img"
                    type="text"
                    value={categoryForm.cardImage}
                    onChange={e => setCategoryForm(prev => ({ ...prev, cardImage: e.target.value }))}
                    placeholder="/images/img-kurta.jfif or https://..."
                    className="flex-1 border border-hairline px-3 py-2 text-xs outline-none focus:border-oxblood"
                  />
                  <label className="px-3 py-2 border border-hairline text-xs cursor-pointer hover:border-oxblood inline-flex items-center gap-1 shrink-0">
                    <Upload size={13} />
                    <span>{catUploadingField === 'cardImage' ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => handleCategoryImageUpload('cardImage', e)}
                      className="hidden"
                    />
                  </label>
                </div>
                <select
                  aria-label="Choose preset card image"
                  value=""
                  onChange={e => {
                    if (e.target.value) setCategoryForm(prev => ({ ...prev, cardImage: e.target.value }));
                  }}
                  className="mt-1.5 w-full border border-hairline px-2.5 py-1.5 text-xs text-stone bg-transparent outline-none"
                >
                  <option value="">Or select a site asset preset...</option>
                  {PRESET_IMAGES.map(img => (
                    <option key={img.value} value={img.value}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Collection Hero Banner Image */}
              <div>
                <label htmlFor="cat-hero-img" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                  Collection Page Hero Banner
                </label>
                <div className="flex gap-2">
                  <input
                    id="cat-hero-img"
                    type="text"
                    value={categoryForm.heroImage}
                    onChange={e => setCategoryForm(prev => ({ ...prev, heroImage: e.target.value }))}
                    placeholder="/images/hero-kurta.jfif or https://..."
                    className="flex-1 border border-hairline px-3 py-2 text-xs outline-none focus:border-oxblood"
                  />
                  <label className="px-3 py-2 border border-hairline text-xs cursor-pointer hover:border-oxblood inline-flex items-center gap-1 shrink-0">
                    <Upload size={13} />
                    <span>{catUploadingField === 'heroImage' ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => handleCategoryImageUpload('heroImage', e)}
                      className="hidden"
                    />
                  </label>
                </div>
                <select
                  aria-label="Choose preset hero banner"
                  value=""
                  onChange={e => {
                    if (e.target.value) setCategoryForm(prev => ({ ...prev, heroImage: e.target.value }));
                  }}
                  className="mt-1.5 w-full border border-hairline px-2.5 py-1.5 text-xs text-stone bg-transparent outline-none"
                >
                  <option value="">Or select a hero banner preset...</option>
                  {PRESET_IMAGES.map(img => (
                    <option key={img.value} value={img.value}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Optional Essentials Overrides */}
              {categoryForm.showInEssentials && (
                <div className="border border-hairline p-3.5 space-y-3 bg-parchment/30">
                  <p className="text-[10px] uppercase tracking-[0.15em] text-stone font-medium">
                    &ldquo;The Essentials&rdquo; Card Details
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="cat-ess-title" className="text-[10px] text-stone block mb-1">
                        Essential Title
                      </label>
                      <input
                        id="cat-ess-title"
                        type="text"
                        value={categoryForm.essentialTitle || ''}
                        onChange={e => setCategoryForm(prev => ({ ...prev, essentialTitle: e.target.value }))}
                        placeholder="e.g. Classic Kurta"
                        className="w-full border border-hairline bg-ivory px-2.5 py-1.5 text-xs outline-none focus:border-oxblood"
                      />
                    </div>
                    <div>
                      <label htmlFor="cat-ess-desc" className="text-[10px] text-stone block mb-1">
                        Essential Subtitle
                      </label>
                      <input
                        id="cat-ess-desc"
                        type="text"
                        value={categoryForm.essentialDesc || ''}
                        onChange={e => setCategoryForm(prev => ({ ...prev, essentialDesc: e.target.value }))}
                        placeholder="e.g. Premium cotton"
                        className="w-full border border-hairline bg-ivory px-2.5 py-1.5 text-xs outline-none focus:border-oxblood"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cat-ess-img" className="text-[10px] text-stone block mb-1">
                      Essential Image URL
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="cat-ess-img"
                        type="text"
                        value={categoryForm.essentialImage || ''}
                        onChange={e => setCategoryForm(prev => ({ ...prev, essentialImage: e.target.value }))}
                        placeholder="/images/ess-kurta.jfif"
                        className="flex-1 border border-hairline bg-ivory px-2.5 py-1.5 text-xs outline-none focus:border-oxblood"
                      />
                      <label className="px-2.5 py-1.5 border border-hairline bg-ivory text-xs cursor-pointer hover:border-oxblood inline-flex items-center gap-1 shrink-0">
                        <Upload size={12} />
                        <span>{catUploadingField === 'essentialImage' ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={e => handleCategoryImageUpload('essentialImage', e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Header Dropdown Sub-links */}
              <div className="border-t border-hairline pt-4 space-y-2.5">
                <p className="text-[10px] uppercase tracking-[0.15em] text-stone font-medium">
                  Header Dropdown Links ({(categoryForm.subLinks || []).length})
                </p>
                {(categoryForm.subLinks || []).length > 0 && (
                  <div className="space-y-1.5">
                    {(categoryForm.subLinks || []).map(sub => (
                      <div key={sub.id} className="flex items-center justify-between gap-2 bg-parchment/50 border border-hairline px-3 py-1.5 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium text-ink truncate">{sub.label}</p>
                          <p className="text-[10px] text-stone truncate">{sub.path}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveSubLink(sub.id)}
                          className="text-stone hover:text-terracotta p-1"
                          aria-label={`Remove ${sub.label}`}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={subLinkLabelDraft}
                    onChange={e => setSubLinkLabelDraft(e.target.value)}
                    placeholder="Dropdown label (e.g. Cotton Kurtas)"
                    className="border border-hairline px-2.5 py-1.5 text-xs outline-none focus:border-oxblood"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={subLinkPathDraft}
                      onChange={e => setSubLinkPathDraft(e.target.value)}
                      placeholder="/collections/men?sub=..."
                      className="flex-1 min-w-0 border border-hairline px-2.5 py-1.5 text-xs outline-none focus:border-oxblood"
                    />
                    <button
                      type="button"
                      onClick={handleAddSubLink}
                      className="px-3 py-1.5 border border-hairline text-xs hover:border-oxblood hover:text-oxblood shrink-0"
                    >
                      Add Link
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={catSaving}
                className="w-full flex items-center justify-center gap-2 bg-oxblood text-ivory py-3 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors disabled:opacity-60"
              >
                {editingCategoryId ? (
                  <>
                    <Check size={14} /> {catSaving ? 'Saving...' : 'Update Category'}
                  </>
                ) : (
                  <>
                    <Plus size={14} /> {catSaving ? 'Adding...' : 'Add Category'}
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Categories List */}
          <div className="lg:col-span-7 bg-ivory border border-hairline">
            <div className="p-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium">Storefront Categories ({categories.length})</h2>
                <p className="text-xs text-stone">
                  Top categories marked &ldquo;Show in Header&rdquo; appear with dropdown menus in your navigation bar.
                </p>
              </div>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] uppercase tracking-[0.14em] text-oxblood hover:underline inline-flex items-center gap-1"
              >
                Preview Store <ExternalLink size={12} />
              </a>
            </div>

            {categories.length === 0 ? (
              <div className="p-10 text-center text-sm text-stone">
                No categories configured. Add your first category using the form on the left.
              </div>
            ) : (
              <div className="divide-y divide-hairline">
                {categories.map((cat, idx) => {
                  const isEditingThis = editingCategoryId === cat.id;
                  return (
                    <div
                      key={cat.id}
                      className={`p-4 flex items-start gap-4 transition-colors ${isEditingThis ? 'bg-parchment/70' : 'hover:bg-parchment/30'
                        }`}
                    >
                      <img
                        src={cat.cardImage || '/images/img-kurta.jfif'}
                        alt={cat.navLabel}
                        className="w-14 h-18 object-cover bg-parchment border border-hairline shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-medium text-ink">{cat.navLabel}</h3>
                          <span className="text-[11px] text-stone">({cat.name})</span>
                        </div>
                        {cat.tagline && <p className="text-xs text-stone mt-0.5 truncate">{cat.tagline}</p>}
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {cat.showInHeader && (
                            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 bg-oxblood/10 text-oxblood">
                              Header
                            </span>
                          )}
                          {cat.showInFooter && (
                            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 bg-parchment border border-hairline text-ink">
                              Footer
                            </span>
                          )}
                          {cat.showOnHome && (
                            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 bg-sage/15 text-sage">
                              Homepage Tile
                            </span>
                          )}
                          {cat.showInEssentials && (
                            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 bg-brass/15 text-brass">
                              Essentials
                            </span>
                          )}
                          {cat.subLinks && cat.subLinks.length > 0 && (
                            <span className="text-[10px] text-stone py-0.5 px-1">
                              · {cat.subLinks.length} dropdown links
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveCategory(cat.id, 'up')}
                          disabled={idx === 0 || catSaving}
                          className="p-1.5 hover:bg-parchment transition-colors disabled:opacity-30"
                          title="Move up"
                          aria-label={`Move ${cat.navLabel} up`}
                        >
                          <ChevronUp size={14} className="text-stone" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveCategory(cat.id, 'down')}
                          disabled={idx === categories.length - 1 || catSaving}
                          className="p-1.5 hover:bg-parchment transition-colors disabled:opacity-30"
                          title="Move down"
                          aria-label={`Move ${cat.navLabel} down`}
                        >
                          <ChevronDown size={14} className="text-stone" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditCategory(cat)}
                          className="p-1.5 hover:bg-parchment transition-colors text-stone hover:text-ink"
                          title="Edit category"
                          aria-label={`Edit ${cat.navLabel}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          disabled={catSaving}
                          className="p-1.5 hover:bg-parchment transition-colors text-stone hover:text-terracotta"
                          title="Delete category"
                          aria-label={`Delete ${cat.navLabel}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Banners */}
      {activeTab === 'banners' && (
        <div role="tabpanel" aria-labelledby="tab-banners" className="bg-ivory border border-hairline">
          <div className="p-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-medium">Top Announcement Bar Messages</h2>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newBannerText}
                onChange={e => setNewBannerText(e.target.value)}
                placeholder="Add new announcement text..."
                className="border border-hairline px-3 py-1.5 text-sm outline-none focus:border-oxblood"
              />
              <button
                type="button"
                onClick={addBanner}
                className="flex items-center gap-1 bg-oxblood text-ivory px-3 py-1.5 text-[11px] uppercase tracking-[0.15em]"
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>
          <div className="divide-y divide-hairline">
            {banners.map(banner => (
              <div key={banner.id} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${banner.active ? 'bg-sage' : 'bg-stone/30'}`} />
                  <p className="text-sm">{banner.text}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleBanner(banner.id)}
                    className={`text-[10px] uppercase tracking-wider px-2 py-1 border ${banner.active ? 'border-sage/30 text-sage bg-sage/10' : 'border-hairline text-stone'
                      }`}
                  >
                    {banner.active ? 'Active' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBanner(banner.id)}
                    className="text-stone hover:text-terracotta p-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: FAQs Manager (Add, Update, Reorder, Delete) */}
      {activeTab === 'faqs' && (
        <div role="tabpanel" aria-labelledby="tab-faqs" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add / Edit FAQ Form */}
          <div className="lg:col-span-5 bg-ivory border border-hairline p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-hairline">
              <div>
                <h2 className="text-base font-medium">
                  {editingFaqId ? 'Edit FAQ Item' : 'Add New FAQ'}
                </h2>
                <p className="text-xs text-stone">
                  Changes sync immediately to the storefront /faqs page.
                </p>
              </div>
              {editingFaqId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFaqId(null);
                    setFaqForm(EMPTY_FAQ_FORM);
                  }}
                  className="text-xs text-stone hover:text-ink inline-flex items-center gap-1"
                >
                  <X size={14} /> Cancel
                </button>
              )}
            </div>

            <form onSubmit={handleFaqSubmit} className="space-y-4">
              <div>
                <label htmlFor="faq-category" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                  Category
                </label>
                <input
                  id="faq-category"
                  type="text"
                  list={categoryListId}
                  required
                  value={faqForm.category}
                  onChange={e => setFaqForm(prev => ({ ...prev, category: e.target.value }))}
                  placeholder="e.g. Orders & Payments"
                  className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                />
                <datalist id={categoryListId}>
                  <option value="Orders & Payments" />
                  <option value="Sizing, Fabrics & Tailoring" />
                  <option value="Shipping & Delivery" />
                  <option value="Returns, Exchanges & Garment Care" />
                  {faqCategories.map(cat => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="faq-question" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                  Question *
                </label>
                <input
                  id="faq-question"
                  type="text"
                  required
                  value={faqForm.question}
                  onChange={e => setFaqForm(prev => ({ ...prev, question: e.target.value }))}
                  placeholder="e.g. Do you offer Cash on Delivery?"
                  className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                />
              </div>

              <div>
                <label htmlFor="faq-answer" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                  Answer *
                </label>
                <textarea
                  id="faq-answer"
                  rows={4}
                  required
                  value={faqForm.answer}
                  onChange={e => setFaqForm(prev => ({ ...prev, answer: e.target.value }))}
                  placeholder="Write a clear, helpful answer..."
                  className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label htmlFor="faq-link-label" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Link Label (Optional)
                  </label>
                  <input
                    id="faq-link-label"
                    type="text"
                    value={faqForm.linkLabel}
                    onChange={e => setFaqForm(prev => ({ ...prev, linkLabel: e.target.value }))}
                    placeholder="e.g. Open Size Guide"
                    className="w-full border border-hairline px-3 py-2 text-sm outline-none focus:border-oxblood"
                  />
                </div>
                <div>
                  <label htmlFor="faq-link-url" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Link URL (Optional)
                  </label>
                  <input
                    id="faq-link-url"
                    type="text"
                    value={faqForm.linkUrl}
                    onChange={e => setFaqForm(prev => ({ ...prev, linkUrl: e.target.value }))}
                    placeholder="e.g. /size-guide"
                    className="w-full border border-hairline px-3 py-2 text-sm outline-none focus:border-oxblood"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={faqSaving}
                className="w-full flex items-center justify-center gap-2 bg-oxblood text-ivory py-3 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors disabled:opacity-60"
              >
                {editingFaqId ? (
                  <>
                    <Check size={14} /> {faqSaving ? 'Updating...' : 'Update FAQ Item'}
                  </>
                ) : (
                  <>
                    <Plus size={14} /> {faqSaving ? 'Adding...' : 'Add FAQ Item'}
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Existing FAQs List */}
          <div className="lg:col-span-7 bg-ivory border border-hairline">
            <div className="p-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium">Published FAQs ({filteredFaqs.length})</h2>
              </div>
              <div className="flex items-center gap-3">
                <select
                  aria-label="Filter FAQs by category"
                  value={faqFilterCategory}
                  onChange={e => setFaqFilterCategory(e.target.value)}
                  className="border border-hairline px-3 py-1.5 text-xs bg-transparent outline-none focus:border-oxblood"
                >
                  <option value="all">All Categories ({faqs.length})</option>
                  {faqCategories.map(cat => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <a
                  href="/faqs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] uppercase tracking-[0.14em] text-oxblood hover:underline inline-flex items-center gap-1"
                >
                  Preview <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {filteredFaqs.length === 0 ? (
              <div className="p-10 text-center text-sm text-stone">
                No FAQs in this view yet. Add a question using the form on the left.
              </div>
            ) : (
              <div className="divide-y divide-hairline">
                {filteredFaqs.map(item => {
                  const globalIdx = faqs.findIndex(f => f.id === item.id);
                  const isEditingThis = editingFaqId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`p-5 transition-colors ${isEditingThis ? 'bg-parchment/70' : 'hover:bg-parchment/30'}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <span className="inline-block text-[10px] uppercase tracking-[0.16em] text-brass mb-1">
                            {item.category}
                          </span>
                          <h3 className="text-sm font-medium text-ink mb-1.5">{item.question}</h3>
                          <p className="text-xs text-stone leading-relaxed">{item.answer}</p>
                          {item.linkLabel && item.linkUrl && (
                            <p className="text-[11px] text-oxblood mt-2">
                              Link: {item.linkLabel} ({item.linkUrl})
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveFaq(item.id, 'up')}
                            disabled={globalIdx === 0 || faqSaving}
                            className="p-1.5 hover:bg-parchment transition-colors disabled:opacity-30"
                            title="Move up"
                            aria-label={`Move ${item.question} up`}
                          >
                            <ChevronUp size={14} className="text-stone" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveFaq(item.id, 'down')}
                            disabled={globalIdx === faqs.length - 1 || faqSaving}
                            className="p-1.5 hover:bg-parchment transition-colors disabled:opacity-30"
                            title="Move down"
                            aria-label={`Move ${item.question} down`}
                          >
                            <ChevronDown size={14} className="text-stone" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEditFaq(item)}
                            className="p-1.5 hover:bg-parchment transition-colors text-stone hover:text-ink"
                            title="Edit FAQ"
                            aria-label={`Edit ${item.question}`}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFaq(item.id)}
                            disabled={faqSaving}
                            className="p-1.5 hover:bg-parchment transition-colors text-stone hover:text-terracotta"
                            title="Delete FAQ"
                            aria-label={`Delete ${item.question}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Contact Us Details + Customer Inquiries */}
      {activeTab === 'contact' && (
        <div role="tabpanel" aria-labelledby="tab-contact" className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Contact Us Editor Form */}
            <form
              onSubmit={handleSaveContactInfo}
              className="lg:col-span-8 bg-ivory border border-hairline p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-hairline">
                <div>
                  <h2 className="text-base font-medium">Contact Us Page & WhatsApp Details</h2>
                  <p className="text-xs text-stone">
                    Updates the Contact Us page and the floating WhatsApp chat icon across the entire store.
                  </p>
                </div>
                <a
                  href="/contact-us"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] uppercase tracking-[0.14em] text-oxblood hover:underline inline-flex items-center gap-1"
                >
                  View Contact Page <ExternalLink size={12} />
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-whatsapp" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    WhatsApp Number
                  </label>
                  <input
                    id="contact-whatsapp"
                    type="text"
                    required
                    value={contactInfo.whatsappNumber}
                    onChange={e =>
                      setContactInfo(prev => ({ ...prev, whatsappNumber: e.target.value }))
                    }
                    placeholder="+92 355 6491100"
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
                <div>
                  <label htmlFor="contact-whatsapp-sub" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    WhatsApp Helper Note
                  </label>
                  <input
                    id="contact-whatsapp-sub"
                    type="text"
                    value={contactInfo.whatsappSubtext}
                    onChange={e =>
                      setContactInfo(prev => ({ ...prev, whatsappSubtext: e.target.value }))
                    }
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-email-input" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Support Email
                  </label>
                  <input
                    id="contact-email-input"
                    type="email"
                    required
                    value={contactInfo.email}
                    onChange={e => setContactInfo(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="concierge@needlecollection.com"
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email-sub" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Email Response Note
                  </label>
                  <input
                    id="contact-email-sub"
                    type="text"
                    value={contactInfo.emailSubtext}
                    onChange={e =>
                      setContactInfo(prev => ({ ...prev, emailSubtext: e.target.value }))
                    }
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-hours-days" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Concierge Days
                  </label>
                  <input
                    id="contact-hours-days"
                    type="text"
                    value={contactInfo.hoursDays}
                    onChange={e =>
                      setContactInfo(prev => ({ ...prev, hoursDays: e.target.value }))
                    }
                    placeholder="Monday – Saturday"
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
                <div>
                  <label htmlFor="contact-hours-time" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Concierge Hours
                  </label>
                  <input
                    id="contact-hours-time"
                    type="text"
                    value={contactInfo.hoursTime}
                    onChange={e =>
                      setContactInfo(prev => ({ ...prev, hoursTime: e.target.value }))
                    }
                    placeholder="10:00 AM – 8:00 PM PKT"
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-studio" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Atelier / Dispatch Location
                  </label>
                  <input
                    id="contact-studio"
                    type="text"
                    value={contactInfo.studioLocation}
                    onChange={e =>
                      setContactInfo(prev => ({ ...prev, studioLocation: e.target.value }))
                    }
                    placeholder="Gulberg III, Lahore"
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
                <div>
                  <label htmlFor="contact-studio-sub" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Studio Subtext
                  </label>
                  <input
                    id="contact-studio-sub"
                    type="text"
                    value={contactInfo.studioSubtext}
                    onChange={e =>
                      setContactInfo(prev => ({ ...prev, studioSubtext: e.target.value }))
                    }
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-hairline space-y-4">
                <div>
                  <label htmlFor="contact-page-title" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Page Heading
                  </label>
                  <input
                    id="contact-page-title"
                    type="text"
                    value={contactInfo.pageTitle}
                    onChange={e =>
                      setContactInfo(prev => ({ ...prev, pageTitle: e.target.value }))
                    }
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                  />
                </div>
                <div>
                  <label htmlFor="contact-page-subtitle" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                    Page Subtitle
                  </label>
                  <textarea
                    id="contact-page-subtitle"
                    rows={2}
                    value={contactInfo.pageSubtitle}
                    onChange={e =>
                      setContactInfo(prev => ({ ...prev, pageSubtitle: e.target.value }))
                    }
                    className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood resize-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 bg-oxblood text-ivory px-6 py-3 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors disabled:opacity-60"
              >
                <Save size={14} /> {saving ? 'Saving...' : 'Save Contact Details'}
              </button>
            </form>

            {/* Live Card Preview */}
            <div className="lg:col-span-4 bg-parchment border border-hairline p-6 space-y-4">
              <p className="text-[10px] uppercase tracking-[0.18em] text-stone">Live Storefront Preview</p>
              <div className="bg-ivory border border-hairline p-5 space-y-4">
                <div>
                  <p className="font-display text-2xl text-ink">{contactInfo.pageTitle || 'Contact Us'}</p>
                  <p className="text-xs text-stone mt-1">{contactInfo.pageSubtitle}</p>
                </div>
                <div className="pt-3 border-t border-hairline space-y-2 text-xs">
                  <p className="flex items-center gap-2 text-ink">
                    <MessageCircle size={13} className="text-oxblood shrink-0" />
                    <span>{contactInfo.whatsappNumber}</span>
                  </p>
                  <p className="flex items-center gap-2 text-ink break-all">
                    <Mail size={13} className="text-oxblood shrink-0" />
                    <span>{contactInfo.email}</span>
                  </p>
                  <p className="text-stone">
                    {contactInfo.hoursDays} · {contactInfo.hoursTime}
                  </p>
                  <p className="text-stone">{contactInfo.studioLocation}</p>
                </div>
                <a
                  href={getWhatsAppUrl(contactInfo.whatsappNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-oxblood hover:underline"
                >
                  Test WhatsApp Redirect <ExternalLink size={11} />
                </a>
              </div>
            </div>
          </div>

          {/* Bank Transfer Account Details Form */}
          <form
            onSubmit={handleSaveBankDetails}
            className="bg-ivory border border-hairline p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-hairline">
              <div>
                <h2 className="text-base font-medium flex items-center gap-2">
                  <Building2 size={16} className="text-oxblood" /> Bank Transfer Account Details
                </h2>
                <p className="text-xs text-stone mt-0.5">
                  Shown at checkout when buyers choose Direct Bank Transfer and upload a payment screenshot.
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
                <label htmlFor="bank-name" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                  Bank Name
                </label>
                <input
                  id="bank-name"
                  type="text"
                  value={bankDetails.bankName}
                  onChange={e => setBankDetails(prev => ({ ...prev, bankName: e.target.value }))}
                  placeholder="e.g. Meezan Bank"
                  className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                />
              </div>
              <div>
                <label htmlFor="bank-account-title" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                  Account Title
                </label>
                <input
                  id="bank-account-title"
                  type="text"
                  value={bankDetails.accountTitle}
                  onChange={e => setBankDetails(prev => ({ ...prev, accountTitle: e.target.value }))}
                  placeholder="e.g. Needle Collection"
                  className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood"
                />
              </div>
              <div>
                <label htmlFor="bank-account-number" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                  Account Number
                </label>
                <input
                  id="bank-account-number"
                  type="text"
                  value={bankDetails.accountNumber}
                  onChange={e => setBankDetails(prev => ({ ...prev, accountNumber: e.target.value }))}
                  placeholder="0281-0108492014"
                  className="w-full border border-hairline px-3 py-2.5 text-sm font-mono outline-none focus:border-oxblood"
                />
              </div>
              <div>
                <label htmlFor="bank-iban" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                  IBAN (Optional)
                </label>
                <input
                  id="bank-iban"
                  type="text"
                  value={bankDetails.iban}
                  onChange={e => setBankDetails(prev => ({ ...prev, iban: e.target.value }))}
                  placeholder="PK42MEZN0002810108492014"
                  className="w-full border border-hairline px-3 py-2.5 text-sm font-mono outline-none focus:border-oxblood"
                />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="bank-instructions" className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1 block">
                  Transfer Instructions
                </label>
                <textarea
                  id="bank-instructions"
                  rows={2}
                  value={bankDetails.instructions}
                  onChange={e => setBankDetails(prev => ({ ...prev, instructions: e.target.value }))}
                  className="w-full border border-hairline px-3 py-2.5 text-sm outline-none focus:border-oxblood resize-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 bg-oxblood text-ivory px-6 py-3 text-[11px] uppercase tracking-[0.16em] font-medium hover:bg-ink transition-colors disabled:opacity-60"
            >
              <Save size={14} /> {saving ? 'Saving...' : 'Save Bank Account Details'}
            </button>
          </form>

          {/* Customer Inquiries Table */}
          <div className="bg-ivory border border-hairline">
            <div className="p-4 border-b border-hairline flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium">Customer Inquiries ({inquiries.length})</h2>
                <p className="text-xs text-stone">Messages submitted through the Contact Us page</p>
              </div>
              <button
                type="button"
                onClick={fetchInquiries}
                className="text-[11px] uppercase tracking-[0.14em] text-oxblood hover:underline"
              >
                Refresh
              </button>
            </div>

            {inquiriesLoading ? (
              <div className="p-8 text-center text-sm text-stone">Loading inquiries...</div>
            ) : inquiries.length === 0 ? (
              <div className="p-8 text-center text-sm text-stone">
                No customer inquiries submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-hairline">
                {inquiries.map(inq => (
                  <div key={inq.id} className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 ${inq.status === 'resolved'
                            ? 'bg-sage/15 text-sage'
                            : 'bg-oxblood/10 text-oxblood'
                            }`}
                        >
                          {inq.status}
                        </span>
                        <span className="text-[10px] uppercase tracking-[0.14em] text-brass">
                          {inq.topic}
                        </span>
                        {inq.orderNumber && (
                          <span className="text-xs text-ink font-medium">Order #{inq.orderNumber}</span>
                        )}
                        <span className="text-xs text-stone">
                          · {new Date(inq.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-ink">
                        {inq.name} ·{' '}
                        <a href={`mailto:${inq.email}`} className="text-oxblood hover:underline font-normal">
                          {inq.email}
                        </a>
                        {inq.phone && <span className="text-stone font-normal"> · {inq.phone}</span>}
                      </p>
                      <p className="text-sm text-stone leading-relaxed">{inq.message}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {inq.phone && (
                        <a
                          href={getWhatsAppUrl(
                            inq.phone,
                            `Assalam o Alaikum ${inq.name}, following up on your Needle Collection inquiry (${inq.topic}).`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 border border-hairline text-xs text-stone hover:text-oxblood hover:border-oxblood transition-colors"
                          title="Message on WhatsApp"
                        >
                          <MessageCircle size={14} />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleInquiryStatus(inq)}
                        className="px-3 py-1.5 border border-hairline text-[10px] uppercase tracking-[0.14em] hover:border-oxblood transition-colors inline-flex items-center gap-1"
                      >
                        <CheckCircle2 size={12} className="text-sage" />
                        {inq.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteInquiry(inq.id)}
                        className="p-2 text-stone hover:text-terracotta"
                        title="Delete inquiry"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Help Pages Directory */}
      {activeTab === 'pages' && (
        <div role="tabpanel" aria-labelledby="tab-pages" className="bg-ivory border border-hairline">
          <div className="p-4 border-b border-hairline flex items-center justify-between">
            <h2 className="text-sm font-medium">Help & Policy Storefront Pages</h2>
          </div>
          <div className="divide-y divide-hairline">
            {[
              { name: 'Size Guide', path: '/size-guide', editTab: null },
              { name: 'Shipping & Returns', path: '/shipping-returns', editTab: null },
              { name: 'Track Order', path: '/track-order', editTab: null },
              { name: 'FAQs', path: '/faqs', editTab: 'faqs' as const },
              { name: 'Contact Us', path: '/contact-us', editTab: 'contact' as const },
              { name: 'Header & Storefront Categories', path: '/collections/men', editTab: 'categories' as const },
            ].map(page => (
              <div
                key={page.name}
                className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-parchment/30 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium">{page.name}</p>
                  <p className="text-xs text-stone">{page.path}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase tracking-wider text-sage bg-sage/10 px-2 py-0.5">
                    Published
                  </span>
                  {page.editTab && (
                    <button
                      type="button"
                      onClick={() => setActiveTab(page.editTab)}
                      className="text-[11px] uppercase tracking-[0.14em] text-oxblood hover:underline"
                    >
                      Edit Content
                    </button>
                  )}
                  <Link
                    to={page.path}
                    className="text-[11px] uppercase tracking-[0.14em] text-stone hover:text-ink inline-flex items-center gap-1"
                  >
                    Open <ExternalLink size={12} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
