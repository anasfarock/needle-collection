import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef, ReactNode } from 'react';

// Types
export interface Product {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  subcategory: string;
  fabric: string;
  season: string;
  status: 'draft' | 'active' | 'archived';
  price: number;
  compareAtPrice?: number;
  images: string[];
  colors: { name: string; hex: string }[];
  sizes: string[];
  stock: number;
  isNew?: boolean;
  isSale?: boolean;
  publishedAt?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  size: string;
  color: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customer: Customer;
  items: { product: Product; quantity: number; size: string; color: string; price: number }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  status: 'pending' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'unpaid' | 'pending_verification' | 'approved' | 'paid' | 'rejected' | 'refunded';
  paymentMethod: 'cod' | 'bank_transfer' | 'jazzcash' | 'easypaisa' | 'card';
  shippingAddress: {
    name: string;
    phone: string;
    email?: string;
    address: string;
    city: string;
    area: string;
    landmark?: string;
  };
  notes?: string;
  paymentScreenshot?: string;
  seenAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export function isOrderUnseen(order: Order): boolean {
  return order.seenAt ? false : order.seenAt === null || order.status === 'pending';
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  city?: string;
  totalOrders: number;
  totalSpent: number;
  createdAt: string;
  lastOrderAt?: string;
}

export interface DashboardStats {
  todaySales: number;
  todayOrders: number;
  pendingOrders: number;
  totalCustomers: number;
  totalRevenue: number;
  conversionRate: number;
}

export interface AdminProfile {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface ContentBlock {
  id: string;
  type: 'hero' | 'collection_grid' | 'product_carousel' | 'editorial' | 'usp_strip' | 'newsletter';
  title: string;
  visible: boolean;
  content: Record<string, string>;
}

export interface BannerItem {
  id: string;
  text: string;
  active: boolean;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  linkLabel?: string;
  linkUrl?: string;
}

export interface ContactInfo {
  whatsappNumber: string;
  whatsappSubtext: string;
  email: string;
  emailSubtext: string;
  hoursDays: string;
  hoursTime: string;
  studioLocation: string;
  studioSubtext: string;
  pageTitle: string;
  pageSubtitle: string;
}

export interface BankDetails {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
  instructions: string;
}

export interface ContactInquiry {
  id: string;
  topic: string;
  name: string;
  email: string;
  phone?: string;
  orderNumber?: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface CategoryChildLink {
  id: string;
  label: string;
  path?: string;
}

export interface StoreCategory {
  id: string;
  name: string;
  navLabel: string;
  homeTitle?: string;
  tagline: string;
  cardImage: string;
  heroImage: string;
  essentialTitle?: string;
  essentialDesc?: string;
  essentialImage?: string;
  showInHeader: boolean;
  showInFooter: boolean;
  showOnHome: boolean;
  showInEssentials: boolean;
  subLinks: CategoryChildLink[];
}

export interface SiteContent {
  blocks: ContentBlock[];
  banners: BannerItem[];
  faqs: FaqItem[];
  contactInfo: ContactInfo;
  categories: StoreCategory[];
  bankDetails: BankDetails;
}

export function formatPaymentMethod(method: string): string {
  if (method === 'cod') return 'Cash on Delivery';
  if (method === 'bank_transfer') return 'Bank Transfer';
  return method.replace(/_/g, ' ');
}

export function getPaymentStatusMeta(paymentStatus: Order['paymentStatus']): {
  label: string;
  badgeClass: string;
  textClass: string;
} {
  switch (paymentStatus) {
    case 'pending_verification':
      return {
        label: 'Pending Payment',
        badgeClass: 'bg-brass/15 text-brass border border-brass/30',
        textClass: 'text-brass',
      };
    case 'approved':
      return {
        label: 'Payment Approved',
        badgeClass: 'bg-sage/15 text-sage border border-sage/30',
        textClass: 'text-sage',
      };
    case 'paid':
      return {
        label: 'Paid',
        badgeClass: 'bg-sage/15 text-sage border border-sage/30',
        textClass: 'text-sage',
      };
    case 'rejected':
      return {
        label: 'Payment Rejected',
        badgeClass: 'bg-oxblood/15 text-oxblood border border-oxblood/30',
        textClass: 'text-oxblood',
      };
    case 'refunded':
      return {
        label: 'Refunded',
        badgeClass: 'bg-stone/15 text-stone border border-stone/30',
        textClass: 'text-stone',
      };
    default:
      return {
        label: 'Unpaid (COD)',
        badgeClass: 'bg-stone/10 text-stone border border-hairline',
        textClass: 'text-brass',
      };
  }
}

// Initial seed data (empty so only real database products/orders/customers are used)
export const initialProducts: Product[] = [];

export const initialCustomers: Customer[] = [];

export const initialOrders: Order[] = [];

const initialSiteContent: SiteContent = {
  blocks: [
    {
      id: '1',
      type: 'hero',
      title: 'Hero Banner',
      visible: true,
      content: {
        subtitle: "The Gentleman's Edit — 2026",
        headline: 'Crafted for the Modern Man',
        body: 'Shalwar kameez, kurtas, and waistcoats — tailored with heritage craftsmanship for the man who commands every room he enters.',
        cta: 'Shop Men',
      },
    },
    { id: '2', type: 'collection_grid', title: 'Category Tiles', visible: true, content: { title: 'Shop by Category' } },
    { id: '3', type: 'product_carousel', title: 'New Arrivals', visible: true, content: { title: 'New Arrivals', collection: 'new' } },
    {
      id: '4',
      type: 'editorial',
      title: 'Wedding Edit',
      visible: true,
      content: {
        subtitle: 'The Wedding Edit',
        headline: 'Command the Grandest Day',
        body: 'From your nikah to the walima, our sherwani and formal collection is crafted for the man who understands that tradition is the ultimate sophistication. Hand-embroidered, regal, unforgettable.',
        cta: 'Explore Collection',
      },
    },
    { id: '5', type: 'product_carousel', title: 'Sale Items', visible: true, content: { title: 'On Sale', collection: 'sale' } },
    { id: '6', type: 'usp_strip', title: 'USP Strip', visible: true, content: {} },
    { id: '7', type: 'newsletter', title: 'Newsletter', visible: true, content: { headline: 'Join the Inner Circle' } },
  ],
  banners: [
    { id: 'b1', text: 'Free Delivery on Orders Above Rs. 3,000', active: true },
    { id: 'b2', text: 'Cash on Delivery Nationwide', active: true },
    { id: 'b3', text: 'New Kurta Collection 2026', active: true },
    { id: 'b4', text: 'Premium Shalwar Kameez', active: true },
    { id: 'b5', text: 'Easy Returns Within 7 Days', active: true },
  ],
  faqs: [
    {
      id: 'faq-1',
      category: 'Orders & Payments',
      question: 'Do you offer Cash on Delivery (COD) across Pakistan?',
      answer:
        'Yes. Cash on Delivery is available in all major cities and districts nationwide. Once placed, COD orders receive a brief phone or WhatsApp confirmation prior to dispatch.',
    },
    {
      id: 'faq-2',
      category: 'Orders & Payments',
      question: 'Which digital and bank payment methods do you accept?',
      answer:
        'We accept Cash on Delivery nationwide and Direct Bank Transfer. When choosing Bank Transfer at checkout, transfer your total bill amount to our official bank account and upload a screenshot of your transfer receipt for quick verification.',
    },
    {
      id: 'faq-3',
      category: 'Orders & Payments',
      question: 'Can I modify my size or cancel an order after placing it?',
      answer:
        'If your parcel has not left our Lahore atelier yet (typically within 3 hours of confirmation), our concierge can update the size, shipping address, or cancel the order immediately on WhatsApp.',
      linkLabel: 'Track Order Status',
      linkUrl: '/track-order',
    },
    {
      id: 'faq-4',
      category: 'Sizing, Fabrics & Tailoring',
      question: 'How do I pick the right Kurta or Shalwar Kameez size?',
      answer:
        'Lay a well-fitting kurta flat and measure straight across 1 inch below the armhole (without doubling), then compare it to our garment measurements table. Our Kurta and Shalwar Kameez cuts run from XS through XL.',
      linkLabel: 'Open Size Guide',
      linkUrl: '/size-guide',
    },
    {
      id: 'faq-5',
      category: 'Sizing, Fabrics & Tailoring',
      question: 'Do your Cotton and Khaddar fabrics shrink after washing?',
      answer:
        'Natural pure Egyptian cotton, linen, and winter khaddar can settle by up to 0.5 inches on the first cold wash. Wash in cool water with mild detergent and hang dry in shade. Wash & Wear and Spun Boski finishes do not shrink.',
    },
    {
      id: 'faq-6',
      category: 'Sizing, Fabrics & Tailoring',
      question: 'Should I size up for Waistcoats or Sherwanis worn over a Kurta?',
      answer:
        'No need to size up. Waistcoats, Imperial Prince Coats, and Sherwanis are already drafted with internal allowance to layer smoothly over a matching-size Needle Collection kurta or kameez.',
    },
    {
      id: 'faq-7',
      category: 'Sizing, Fabrics & Tailoring',
      question: 'How many meters come in an Unstitched fabric suit?',
      answer:
        'Double-width (56-inch arz) unstitched suits include 4.5 meters, while traditional single-width (36-inch arz) fabrics such as fine cotton and boski include 7 meters — enough for any size across XS through XL.',
    },
    {
      id: 'faq-8',
      category: 'Shipping & Delivery',
      question: 'When do I qualify for free nationwide delivery?',
      answer:
        'All orders of Rs. 3,000 or above automatically receive Free Delivery across Pakistan. Orders below Rs. 3,000 carry a flat Rs. 200 courier fee.',
      linkLabel: 'See Delivery Schedule',
      linkUrl: '/shipping-returns',
    },
    {
      id: 'faq-9',
      category: 'Shipping & Delivery',
      question: 'How long will delivery take to reach my city?',
      answer:
        'Lahore, Karachi, Islamabad, and Rawalpindi arrive in 2–3 working days. Other Punjab & KP cities take 3–4 working days, and Sindh, Balochistan, or Northern Areas take 4–5 working days.',
    },
    {
      id: 'faq-10',
      category: 'Shipping & Delivery',
      question: 'How can I check where my order currently is?',
      answer:
        'Visit our Track Order page and enter your Order Number (e.g., NC-2026-1024) to view live progress from confirmation through packing, courier handoff, and delivery.',
      linkLabel: 'Track Your Order',
      linkUrl: '/track-order',
    },
    {
      id: 'faq-11',
      category: 'Returns, Exchanges & Garment Care',
      question: 'What is your return and size exchange policy?',
      answer:
        'You may request an exchange or return within 7 calendar days of receiving your order, provided the garment is unworn, unwashed, and has all original tags and packaging intact.',
      linkLabel: 'Full Return Policy',
      linkUrl: '/shipping-returns',
    },
    {
      id: 'faq-12',
      category: 'Returns, Exchanges & Garment Care',
      question: 'How should I care for Boski, Embroidered Kurtas, and Velvet Prince Coats?',
      answer:
        'Dry clean only for Sherwanis, Velvet Prince Coats, Spun Boski, and embroidered tilla/dabka pieces. For daily cotton and wash & wear kurtas, cold gentle machine or hand wash and warm steam press on the reverse side.',
    },
  ],
  contactInfo: {
    whatsappNumber: '+92 355 6491100',
    whatsappSubtext: 'Fastest response for size advice & order status.',
    email: 'concierge@needlecollection.com',
    emailSubtext: 'Replies within 1 business day.',
    hoursDays: 'Monday – Saturday',
    hoursTime: '10:00 AM – 8:00 PM PKT',
    studioLocation: 'Gulberg III, Lahore',
    studioSubtext: 'Nationwide courier dispatch across Pakistan.',
    pageTitle: 'Contact Us',
    pageSubtitle:
      'Speak directly with our tailoring advisors and customer care team for sizing advice, order updates, or bespoke wedding consultations.',
  },
  bankDetails: {
    bankName: 'Meezan Bank',
    accountTitle: 'Needle Collection',
    accountNumber: '0281-0108492014',
    iban: 'PK42MEZN0002810108492014',
    instructions:
      'Transfer the exact total bill amount to the bank account above, then attach a clear screenshot of your transaction confirmation receipt below.',
  },
  categories: [
    {
      id: 'cat-kurta',
      name: 'Kurta',
      navLabel: 'Kurtas',
      homeTitle: 'Kurtas & Shalwar Kameez',
      tagline: 'Egyptian Cotton · Wash & Wear · Winter Khaddar',
      cardImage: '/images/img-kurta.jfif',
      heroImage: '/images/hero-kurta.jfif',
      essentialTitle: 'Classic Kurta',
      essentialDesc: 'Premium cotton, everyday elegance',
      essentialImage: '/images/ess-kurta.jfif',
      showInHeader: true,
      showInFooter: true,
      showOnHome: true,
      showInEssentials: true,
      subLinks: [
        { id: 'sub-1', label: 'Cotton Kurtas', path: '/collections/men?sub=Kurta' },
        { id: 'sub-2', label: 'Winter Khaddar', path: '/collections/men?sub=Kurta' },
        { id: 'sub-3', label: 'Waistcoats', path: '/collections/men?sub=Waistcoats' },
      ],
    },
    {
      id: 'cat-shalwar-kameez',
      name: 'Shalwar Kameez',
      navLabel: 'Shalwar Kameez',
      homeTitle: 'Shalwar Kameez',
      tagline: 'Wash & Wear · Spun Boski & Silk',
      cardImage: '/images/img-qameez.jfif',
      heroImage: '/images/hero-shalwarqameez.jfif',
      essentialTitle: 'Shalwar Kameez',
      essentialDesc: 'Wash & wear, wrinkle-resistant',
      essentialImage: '/images/ess-qameez.jfif',
      showInHeader: true,
      showInFooter: true,
      showOnHome: false,
      showInEssentials: true,
      subLinks: [
        { id: 'sub-4', label: 'Wash & Wear', path: '/collections/men?sub=Shalwar%20Kameez' },
        { id: 'sub-5', label: 'Boski & Silk', path: '/collections/men?sub=Shalwar%20Kameez' },
        { id: 'sub-6', label: 'Sherwani & Formal', path: '/collections/men?sub=Sherwani' },
        { id: 'sub-7', label: 'Unstitched', path: '/collections/men?sub=Unstitched' },
      ],
    },
    {
      id: 'cat-waistcoats',
      name: 'Waistcoats',
      navLabel: 'Waistcoats',
      homeTitle: 'Waistcoats',
      tagline: 'Structured Formal Layering',
      cardImage: '/images/img-waistcoat.jfif',
      heroImage: '/images/hero-waistcoat.jfif',
      essentialTitle: 'Waistcoats',
      essentialDesc: 'Layered sophistication',
      essentialImage: '/images/ess-waistcoats.jfif',
      showInHeader: false,
      showInFooter: true,
      showOnHome: true,
      showInEssentials: true,
      subLinks: [],
    },
    {
      id: 'cat-sherwani',
      name: 'Sherwani',
      navLabel: 'Sherwani & Formal',
      homeTitle: 'Sherwani & Formal',
      tagline: 'Bespoke Groomswear & Festive',
      cardImage: '/images/img-sherwani.jfif',
      heroImage: '/images/hero-sherwani.jfif',
      essentialTitle: 'Sherwani',
      essentialDesc: 'Regal wedding attire',
      essentialImage: '/images/ess-sherwani.jfif',
      showInHeader: false,
      showInFooter: true,
      showOnHome: true,
      showInEssentials: false,
      subLinks: [],
    },
    {
      id: 'cat-unstitched',
      name: 'Unstitched',
      navLabel: 'Unstitched',
      homeTitle: 'Unstitched Suits',
      tagline: 'Egyptian Cotton & Boski Fabric Cuts',
      cardImage: '/images/img-qameez.jfif',
      heroImage: '/images/hero-shalwarqameez.jfif',
      essentialTitle: 'Unstitched',
      essentialDesc: 'Generous 4.5m & 7m cuts',
      essentialImage: '/images/ess-qameez.jfif',
      showInHeader: false,
      showInFooter: false,
      showOnHome: false,
      showInEssentials: false,
      subLinks: [],
    },
  ],
};

export function getWhatsAppUrl(phoneNumber?: string, message?: string): string {
  const digits = (phoneNumber || initialSiteContent.contactInfo.whatsappNumber).replace(/\D/g, '') || '92355649100';
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

function normalizeSiteContent(raw?: Partial<SiteContent> | null): SiteContent {
  return {
    blocks: Array.isArray(raw?.blocks) && raw.blocks.length > 0 ? raw.blocks : initialSiteContent.blocks,
    banners: Array.isArray(raw?.banners) ? raw.banners : initialSiteContent.banners,
    faqs: Array.isArray(raw?.faqs) ? raw.faqs : initialSiteContent.faqs,
    contactInfo: {
      ...initialSiteContent.contactInfo,
      ...(raw?.contactInfo && typeof raw.contactInfo === 'object' ? raw.contactInfo : {}),
    },
    categories: Array.isArray(raw?.categories) ? raw.categories : initialSiteContent.categories,
    bankDetails: {
      ...initialSiteContent.bankDetails,
      ...(raw?.bankDetails && typeof raw.bankDetails === 'object' ? raw.bankDetails : {}),
    },
  };
}

const TOKEN_STORAGE_KEY = 'nc_admin_token';
const ADMIN_USER_KEY = 'nc_admin_user';
const LOCAL_CREDS_KEY = 'nc_admin_creds';
const PRODUCTS_CACHE_KEY = 'nc_products_cache_v3';
const ORDERS_CACHE_KEY = 'nc_orders_cache_v3';
const CUSTOMERS_CACHE_KEY = 'nc_customers_cache_v3';
const CONTENT_CACHE_KEY = 'nc_content_cache_v4';
const CART_STORAGE_KEY = 'nc_cart';
const WISHLIST_STORAGE_KEY = 'nc_wishlist';
const ORDER_SOUND_STORAGE_KEY = 'nc_admin_order_sound';

// Context
interface StoreContextType {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  siteContent: SiteContent;
  cart: CartItem[];
  wishlist: string[];
  isAdmin: boolean;
  authLoading: boolean;
  dataLoading: boolean;
  adminUser: AdminProfile | null;
  unseenOrders: Order[];
  unseenOrderCount: number;
  newOrderAlerts: Order[];
  ordersSyncedAt: string | null;
  orderSyncing: boolean;
  orderSoundEnabled: boolean;
  setOrderSoundEnabled: (enabled: boolean) => void;
  setIsAdmin: (v: boolean) => void;
  loginAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => void;
  updateAdminProfile: (updates: { name?: string; email?: string; currentPassword?: string; newPassword?: string }) => Promise<{ ok: boolean; error?: string }>;
  addToCart: (product: Product, size: string, color: string) => void;
  removeFromCart: (productId: string, size?: string, color?: string) => void;
  updateCartQuantity: (productId: string, qty: number, size?: string, color?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  addOrder: (order: Order) => Promise<Order>;
  updateOrderStatus: (orderId: string, status?: Order['status'], paymentStatus?: Order['paymentStatus']) => Promise<void>;
  markOrderSeen: (orderId: string) => Promise<void>;
  markAllOrdersSeen: () => Promise<void>;
  dismissOrderAlert: (orderId: string) => void;
  refreshOrders: (force?: boolean) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<{ ok: boolean; error?: string }>;
  addProduct: (product: Omit<Product, 'id'> & { id?: string }) => Promise<Product>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  updateSiteContent: (updates: Partial<SiteContent>) => Promise<{ ok: boolean; error?: string }>;
  refreshData: () => Promise<void>;
  getStats: () => DashboardStats;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;
  return token
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
    : { 'Content-Type': 'application/json' };
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

async function safeParseJsonResponse(res: Response): Promise<{ isJson: boolean; data: any }> {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      const data = await res.json();
      return { isJson: true, data };
    } catch {
      return { isJson: false, data: null };
    }
  }
  return { isJson: false, data: null };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() => readJsonStorage(PRODUCTS_CACHE_KEY, initialProducts));
  const [orders, setOrders] = useState<Order[]>(() => readJsonStorage(ORDERS_CACHE_KEY, initialOrders));
  const [customers, setCustomers] = useState<Customer[]>(() => readJsonStorage(CUSTOMERS_CACHE_KEY, initialCustomers));
  const [siteContent, setSiteContent] = useState<SiteContent>(() =>
    normalizeSiteContent(readJsonStorage<Partial<SiteContent> | null>(CONTENT_CACHE_KEY, null))
  );
  const [dataLoading, setDataLoading] = useState<boolean>(true);

  const [cart, setCart] = useState<CartItem[]>(() => readJsonStorage(CART_STORAGE_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() => readJsonStorage(WISHLIST_STORAGE_KEY, []));

  const [isAdmin, setIsAdminState] = useState<boolean>(false);
  const [adminUser, setAdminUser] = useState<AdminProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [newOrderAlerts, setNewOrderAlerts] = useState<Order[]>([]);
  const [ordersSyncedAt, setOrdersSyncedAt] = useState<string | null>(null);
  const [orderSyncing, setOrderSyncing] = useState<boolean>(false);
  const [orderSoundEnabled, setOrderSoundEnabledState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ORDER_SOUND_STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const hasHydratedOrdersRef = useRef<boolean>(false);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const lastOrderSyncMsRef = useRef<number>(0);

  const setOrderSoundEnabled = useCallback((enabled: boolean) => {
    setOrderSoundEnabledState(enabled);
    try {
      localStorage.setItem(ORDER_SOUND_STORAGE_KEY, enabled ? 'on' : 'off');
    } catch { }
  }, []);

  const syncOrderFeed = useCallback((incoming: Order[]) => {
    if (!hasHydratedOrdersRef.current) {
      hasHydratedOrdersRef.current = true;
      knownOrderIdsRef.current = new Set(incoming.map(o => o.id));
    } else {
      const known = knownOrderIdsRef.current;
      const arrived = incoming.filter(o => !known.has(o.id) && isOrderUnseen(o));
      knownOrderIdsRef.current = new Set(incoming.map(o => o.id));
      if (arrived.length > 0) {
        setNewOrderAlerts(prev => {
          const existingIds = new Set(prev.map(a => a.id));
          const fresh = arrived.filter(o => !existingIds.has(o.id));
          return [...fresh, ...prev].slice(0, 5);
        });
      }
    }
    setOrders(incoming);
    setOrdersSyncedAt(new Date().toISOString());
  }, []);

  useEffect(() => {
    try { localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(products)); } catch { }
  }, [products]);

  useEffect(() => {
    try { localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(orders)); } catch { }
  }, [orders]);

  useEffect(() => {
    try { localStorage.setItem(CUSTOMERS_CACHE_KEY, JSON.stringify(customers)); } catch { }
  }, [customers]);

  useEffect(() => {
    try { localStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify(siteContent)); } catch { }
  }, [siteContent]);

  useEffect(() => {
    try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart)); } catch { }
  }, [cart]);

  useEffect(() => {
    try { localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist)); } catch { }
  }, [wishlist]);

  const refreshData = useCallback(async () => {
    try {
      // Fetch lightweight siteContent (~4KB) immediately in parallel so header/sections don't shift late
      const contentPromise = fetch('/api/content')
        .then(async res => {
          const { isJson, data } = await safeParseJsonResponse(res);
          if (res.ok && isJson && data?.content) {
            setSiteContent(normalizeSiteContent(data.content));
          }
        })
        .catch(() => {});

      const bootstrapPromise = fetch('/api/bootstrap')
        .then(async res => {
          const { isJson, data } = await safeParseJsonResponse(res);
          if (res.ok && isJson && data) {
            if (Array.isArray(data.products)) setProducts(data.products);
            if (Array.isArray(data.orders)) syncOrderFeed(data.orders);
            if (Array.isArray(data.customers)) setCustomers(data.customers);
            if (data.content) setSiteContent(normalizeSiteContent(data.content));
          }
        });

      await Promise.all([contentPromise, bootstrapPromise]);
    } catch (err) {
      console.warn('Could not fetch /api/bootstrap, using cached store state:', err);
    } finally {
      setDataLoading(false);
    }
  }, [syncOrderFeed]);

  const refreshOrders = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastOrderSyncMsRef.current < 2000) return;
    lastOrderSyncMsRef.current = now;
    setOrderSyncing(true);
    try {
      const res = await fetch('/api/orders', { signal: AbortSignal.timeout(8_000) });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (res.ok && isJson && Array.isArray(data?.orders)) {
        const incoming: Order[] = data.orders;
        const prevCount = knownOrderIdsRef.current.size;
        const hasNewIds = incoming.some(o => !knownOrderIdsRef.current.has(o.id));
        syncOrderFeed(incoming);

        if (hasNewIds || incoming.length !== prevCount) {
          fetch('/api/customers', { signal: AbortSignal.timeout(8_000) })
            .then(async cRes => {
              const parsed = await safeParseJsonResponse(cRes);
              if (cRes.ok && parsed.isJson && Array.isArray(parsed.data?.customers)) {
                setCustomers(parsed.data.customers);
              }
            })
            .catch(() => {});
        }
      }
    } catch {
      // Ignore transient polling failures
    } finally {
      setOrderSyncing(false);
    }
  }, [syncOrderFeed]);

  useEffect(() => {
    if (!isAdmin) {
      setNewOrderAlerts([]);
      return;
    }

    refreshOrders(true);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshOrders();
      }
    }, 10_000);

    const handleVisibleOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshOrders();
      }
    };

    document.addEventListener('visibilitychange', handleVisibleOrFocus);
    window.addEventListener('focus', handleVisibleOrFocus);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibleOrFocus);
      window.removeEventListener('focus', handleVisibleOrFocus);
    };
  }, [isAdmin, refreshOrders]);

  useEffect(() => {
    refreshData();

    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const cachedUser = readJsonStorage<AdminProfile | null>(ADMIN_USER_KEY, null);
    if (!token) {
      setAuthLoading(false);
      return;
    }

    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async res => {
        const { isJson, data } = await safeParseJsonResponse(res);
        if (res.ok && isJson && data?.admin) {
          setAdminUser(data.admin);
          localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(data.admin));
          setIsAdminState(true);
        } else if (res.status === 401 && isJson) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          localStorage.removeItem(ADMIN_USER_KEY);
          setAdminUser(null);
          setIsAdminState(false);
        } else if (cachedUser) {
          setAdminUser(cachedUser);
          setIsAdminState(true);
        }
      })
      .catch(() => {
        if (cachedUser) {
          setAdminUser(cachedUser);
          setIsAdminState(true);
        }
      })
      .finally(() => {
        setAuthLoading(false);
      });
  }, [refreshData]);

  const loginAdmin = useCallback(async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      const { isJson, data } = await safeParseJsonResponse(res);

      if (isJson) {
        if (!res.ok) {
          return { ok: false, error: data?.error || 'Invalid email or password.' };
        }
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(data.admin));
        setAdminUser(data.admin);
        setIsAdminState(true);
        await refreshData();
        return { ok: true };
      }
    } catch (err) {
      console.warn('API login unreachable, checking local fallback credentials:', err);
    }

    // Fallback check if serverless function was unreachable
    const savedCreds = readJsonStorage(LOCAL_CREDS_KEY, {
      email: 'admin@needlecollection.com',
      password: 'password123',
      name: 'Admin User',
      role: 'Owner',
    });

    if (normalizedEmail === savedCreds.email.toLowerCase() && password === savedCreds.password) {
      const admin: AdminProfile = {
        id: 'admin-1',
        email: savedCreds.email,
        name: savedCreds.name,
        role: savedCreds.role,
      };
      localStorage.setItem(TOKEN_STORAGE_KEY, `local-token-${Date.now()}`);
      localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(admin));
      setAdminUser(admin);
      setIsAdminState(true);
      return { ok: true };
    }

    return { ok: false, error: 'Invalid email or password.' };
  }, [refreshData]);

  const logoutAdmin = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
    setAdminUser(null);
    setIsAdminState(false);
  }, []);

  const setIsAdmin = useCallback((v: boolean) => {
    if (!v) {
      logoutAdmin();
    } else {
      setIsAdminState(true);
    }
  }, [logoutAdmin]);

  const updateAdminProfile = useCallback(async (updates: {
    name?: string;
    email?: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (isJson) {
        if (!res.ok) {
          return { ok: false, error: data?.error || 'Failed to update profile.' };
        }
        if (data.token) localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        if (data.admin) {
          localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(data.admin));
          setAdminUser(data.admin);
        }
        return { ok: true };
      }
    } catch {
      // Fallback to local update below
    }

    const savedCreds = readJsonStorage(LOCAL_CREDS_KEY, {
      email: 'admin@needlecollection.com',
      password: 'password123',
      name: 'Admin User',
      role: 'Owner',
    });
    if (updates.newPassword && updates.currentPassword !== savedCreds.password) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    const nextCreds = {
      ...savedCreds,
      name: updates.name || savedCreds.name,
      email: updates.email ? updates.email.toLowerCase() : savedCreds.email,
      password: updates.newPassword || savedCreds.password,
    };
    localStorage.setItem(LOCAL_CREDS_KEY, JSON.stringify(nextCreds));
    const nextAdmin: AdminProfile = {
      id: 'admin-1',
      email: nextCreds.email,
      name: nextCreds.name,
      role: nextCreds.role,
    };
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(nextAdmin));
    setAdminUser(nextAdmin);
    return { ok: true };
  }, [refreshData]);

  const addToCart = useCallback((product: Product, size: string, color: string) => {
    setCart(prev => {
      const existing = prev.find(i => i.product.id === product.id && i.size === size && i.color === color);
      if (existing) {
        return prev.map(i => i.product.id === product.id && i.size === size && i.color === color
          ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { product, quantity: 1, size, color }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string, size?: string, color?: string) => {
    setCart(prev => prev.filter(i => {
      if (i.product.id !== productId) return true;
      if (size && i.size !== size) return true;
      if (color && i.color !== color) return true;
      return false;
    }));
  }, []);

  const updateCartQuantity = useCallback((productId: string, qty: number, size?: string, color?: string) => {
    if (qty <= 0) {
      removeFromCart(productId, size, color);
    } else {
      setCart(prev => prev.map(i => {
        if (i.product.id === productId && (!size || i.size === size) && (!color || i.color === color)) {
          return { ...i, quantity: qty };
        }
        return i;
      }));
    }
  }, [removeFromCart]);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist(prev => prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]);
  }, []);

  const addOrder = useCallback(async (order: Order): Promise<Order> => {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: order.customer,
          items: order.items,
          subtotal: order.subtotal,
          discount: order.discount,
          shipping: order.shipping,
          total: order.total,
          paymentMethod: order.paymentMethod,
          shippingAddress: order.shippingAddress,
          notes: order.notes,
          paymentScreenshot: order.paymentScreenshot,
        }),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (!res.ok) {
        if (isJson && data?.error) {
          throw new Error(data.error);
        }
      }
      if (res.ok && isJson && data?.order) {
        knownOrderIdsRef.current.add(data.order.id);
        setOrders(prev => [data.order, ...prev]);
        if (data.customer) {
          setCustomers(prev => {
            const exists = prev.some(c => c.id === data.customer.id || c.phone === data.customer.phone);
            return exists
              ? prev.map(c => (c.id === data.customer.id || c.phone === data.customer.phone ? data.customer : c))
              : [data.customer, ...prev];
          });
        }
        refreshData();
        return data.order;
      }
    } catch (err) {
      if (err instanceof Error && err.message && !err.message.toLowerCase().includes('fetch')) {
        throw err;
      }
      console.warn('Order API fallback to local state:', err);
    }
    const localOrder: Order = { ...order, seenAt: order.seenAt ?? null };
    knownOrderIdsRef.current.add(localOrder.id);
    setOrders(prev => [localOrder, ...prev]);
    return localOrder;
  }, [refreshData]);

  const updateOrderStatus = useCallback(async (orderId: string, status?: Order['status'], paymentStatus?: Order['paymentStatus']) => {
    const nowIso = new Date().toISOString();
    setNewOrderAlerts(prev => prev.filter(o => o.id !== orderId));
    setOrders(prev => prev.map(o => o.id === orderId ? {
      ...o,
      ...(status ? { status } : {}),
      ...(paymentStatus
        ? { paymentStatus }
        : status === 'delivered' && o.paymentStatus === 'unpaid'
          ? { paymentStatus: 'paid' }
          : {}),
      seenAt: o.seenAt || nowIso,
      updatedAt: nowIso,
    } : o));

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status, paymentStatus }),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (res.ok && isJson && data?.order) {
        setOrders(prev => prev.map(o => o.id === orderId ? data.order : o));
      }
    } catch (err) {
      console.warn('Failed to persist order status update:', err);
    }
  }, []);

  const markOrderSeen = useCallback(async (orderId: string) => {
    const nowIso = new Date().toISOString();
    setNewOrderAlerts(prev => prev.filter(o => o.id !== orderId));
    setOrders(prev => prev.map(o => (o.id === orderId && !o.seenAt ? { ...o, seenAt: nowIso } : o)));

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ seen: true }),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (res.ok && isJson && data?.order) {
        setOrders(prev => prev.map(o => o.id === orderId ? data.order : o));
      }
    } catch (err) {
      console.warn('Failed to mark order as seen:', err);
    }
  }, []);

  const markAllOrdersSeen = useCallback(async () => {
    const nowIso = new Date().toISOString();
    setNewOrderAlerts([]);
    setOrders(prev => prev.map(o => (isOrderUnseen(o) ? { ...o, seenAt: o.seenAt || nowIso } : o)));

    try {
      const res = await fetch('/api/orders/mark-seen', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({}),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (res.ok && isJson && Array.isArray(data?.orders)) {
        setOrders(data.orders);
      }
    } catch (err) {
      console.warn('Failed to mark all orders as seen:', err);
    }
  }, []);

  const dismissOrderAlert = useCallback((orderId: string) => {
    setNewOrderAlerts(prev => prev.filter(o => o.id !== orderId));
  }, []);

  const deleteOrder = useCallback(async (orderId: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (isJson && !res.ok) {
        return { ok: false, error: data?.error || 'Failed to delete order.' };
      }
      knownOrderIdsRef.current.delete(orderId);
      setNewOrderAlerts(prev => prev.filter(o => o.id !== orderId));
      setOrders(prev => prev.filter(o => o.id !== orderId));
      if (res.ok && isJson) {
        refreshData();
      }
      return { ok: true };
    } catch (err) {
      console.warn('Failed to delete order via API, falling back to local state:', err);
      knownOrderIdsRef.current.delete(orderId);
      setNewOrderAlerts(prev => prev.filter(o => o.id !== orderId));
      setOrders(prev => prev.filter(o => o.id !== orderId));
      return { ok: true };
    }
  }, [refreshData]);

  const addProduct = useCallback(async (productInput: Omit<Product, 'id'> & { id?: string }): Promise<Product> => {
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(productInput),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (res.ok && isJson && data?.product) {
        setProducts(prev => [data.product, ...prev]);
        return data.product;
      }
    } catch (err) {
      console.warn('Failed to create product via API, using fallback:', err);
    }
    const fallback: Product = {
      ...productInput,
      id: productInput.id || `p${Date.now()}`,
    };
    setProducts(prev => [fallback, ...prev]);
    return fallback;
  }, []);

  const updateProduct = useCallback(async (id: string, updates: Partial<Product>) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (res.ok && isJson && data?.product) {
        setProducts(prev => prev.map(p => p.id === id ? data.product : p));
      }
    } catch (err) {
      console.warn('Failed to update product via API:', err);
    }
  }, []);

  const deleteProduct = useCallback(async (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    try {
      await fetch(`/api/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
    } catch (err) {
      console.warn('Failed to delete product via API:', err);
    }
  }, []);

  const updateSiteContent = useCallback(async (updates: Partial<SiteContent>): Promise<{ ok: boolean; error?: string }> => {
    setSiteContent(prev => normalizeSiteContent({ ...prev, ...updates }));
    try {
      const res = await fetch('/api/content', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (res.ok && isJson && data?.content) {
        setSiteContent(normalizeSiteContent(data.content));
        if (updates.categories) {
          refreshData();
        }
        return { ok: true };
      }
      if (!res.ok) {
        return { ok: false, error: data?.error || 'Failed to save content changes.' };
      }
    } catch (err) {
      console.warn('Failed to update site content via API:', err);
    }
    return { ok: true };
  }, [refreshData]);

  const getStats = useCallback((): DashboardStats => {
    const today = new Date().toISOString().split('T')[0];
    const todayOrders = orders.filter(o => o.createdAt.startsWith(today));
    const todaySales = todayOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'confirmed').length;
    const totalRevenue = orders
      .filter(o => o.paymentStatus === 'paid' || o.paymentStatus === 'approved')
      .reduce((sum, o) => sum + o.total, 0);
    return {
      todaySales,
      todayOrders: todayOrders.length,
      pendingOrders,
      totalCustomers: customers.length,
      totalRevenue,
      conversionRate: 3.2,
    };
  }, [orders, customers]);

  const unseenOrders = useMemo(() => orders.filter(isOrderUnseen), [orders]);
  const unseenOrderCount = unseenOrders.length;

  return (
    <StoreContext.Provider value={{
      products, orders, customers, siteContent, cart, wishlist,
      isAdmin, authLoading, dataLoading, adminUser,
      unseenOrders, unseenOrderCount, newOrderAlerts, ordersSyncedAt, orderSyncing,
      orderSoundEnabled, setOrderSoundEnabled,
      setIsAdmin, loginAdmin, logoutAdmin, updateAdminProfile,
      addToCart, removeFromCart, updateCartQuantity, clearCart, toggleWishlist,
      addOrder, updateOrderStatus, markOrderSeen, markAllOrdersSeen, dismissOrderAlert, refreshOrders, deleteOrder,
      addProduct, updateProduct, deleteProduct,
      updateSiteContent, refreshData, getStats,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used within StoreProvider');
  return context;
}
