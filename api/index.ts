import type { IncomingMessage, ServerResponse } from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

// ============================================================================
// 1. Types & Initial Seed Data
// ============================================================================

export interface ProductData {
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

export interface CustomerData {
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

export interface OrderData {
  id: string;
  orderNumber: string;
  customer: CustomerData;
  items: { product: ProductData; quantity: number; size: string; color: string; price: number }[];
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

export interface ContentBlockData {
  id: string;
  type: 'hero' | 'collection_grid' | 'product_carousel' | 'editorial' | 'usp_strip' | 'newsletter';
  title: string;
  visible: boolean;
  content: Record<string, string>;
}

export interface BannerItemData {
  id: string;
  text: string;
  active: boolean;
}

export interface FaqItemData {
  id: string;
  category: string;
  question: string;
  answer: string;
  linkLabel?: string;
  linkUrl?: string;
}

export interface ContactInfoData {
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

export interface BankDetailsData {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban: string;
  instructions: string;
}

export interface CategoryChildLinkData {
  id: string;
  label: string;
  path?: string;
}

export interface StoreCategoryData {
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
  subLinks: CategoryChildLinkData[];
}

export interface SiteContentData {
  blocks: ContentBlockData[];
  banners: BannerItemData[];
  faqs: FaqItemData[];
  contactInfo: ContactInfoData;
  categories: StoreCategoryData[];
  bankDetails: BankDetailsData;
}

export interface AdminAccount {
  id: string;
  email: string;
  name: string;
  role: string;
  passwordHash: string;
}

export interface ContactMessageData {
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

export const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@needlecollection.com').trim().toLowerCase();
export const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'password123';
export const DEFAULT_ADMIN_NAME = process.env.ADMIN_NAME || 'Admin User';
const JWT_SECRET = process.env.JWT_SECRET || 'needle-collection-secret-key-2026-prod';

export const seedProducts: ProductData[] = [];

export const seedCustomers: CustomerData[] = [];

export const seedOrders: OrderData[] = [];

export const defaultBlocks: ContentBlockData[] = [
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
];

export const defaultBanners: BannerItemData[] = [
  { id: 'b1', text: 'Free Delivery on Orders Above Rs. 3,000', active: true },
  { id: 'b2', text: 'Cash on Delivery Nationwide', active: true },
  { id: 'b3', text: 'New Kurta Collection 2026', active: true },
  { id: 'b4', text: 'Premium Shalwar Kameez', active: true },
  { id: 'b5', text: 'Easy Returns Within 7 Days', active: true },
];

export const defaultFaqs: FaqItemData[] = [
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
];

export const defaultContactInfo: ContactInfoData = {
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
};

export const defaultBankDetails: BankDetailsData = {
  bankName: 'Meezan Bank',
  accountTitle: 'Needle Collection',
  accountNumber: '0281-0108492014',
  iban: 'PK42MEZN0002810108492014',
  instructions:
    'Transfer the exact total bill amount to the bank account above, then attach a clear screenshot of your transaction confirmation receipt below.',
};

export const defaultCategories: StoreCategoryData[] = [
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
];

// ============================================================================
// 2. Password Hashing & JWT Signing (Node built-in crypto)
// ============================================================================

export interface AdminTokenPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = (storedHash || '').split(':');
  if (!salt || !key) return false;
  const hashBuffer = crypto.scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, 'hex');
  if (hashBuffer.length !== keyBuffer.length) return false;
  return crypto.timingSafeEqual(hashBuffer, keyBuffer);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const pad = 4 - (input.length % 4);
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/') + (pad < 4 ? '='.repeat(pad) : '');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

export function signToken(payload: Omit<AdminTokenPayload, 'exp'>, expiresInSeconds = 60 * 60 * 24 * 7): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const fullPayload: AdminTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const data = `${encodedHeader}.${encodedPayload}`;
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(data).digest()
  );
  return `${data}.${signature}`;
}

export function verifyToken(token: string): AdminTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [encodedHeader, encodedPayload, signature] = parts;
    const data = `${encodedHeader}.${encodedPayload}`;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', JWT_SECRET).update(data).digest()
    );
    if (signature !== expectedSig) return null;
    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as AdminTokenPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

// ============================================================================
// 3. Prisma + Vercel Postgres Connection & Auto-Schema / Auto-Seed
// ============================================================================

interface LocalDatabaseSchema {
  admins: AdminAccount[];
  products: ProductData[];
  customers: CustomerData[];
  orders: OrderData[];
  content: SiteContentData;
  messages?: ContactMessageData[];
}

const globalForDb = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaSeeded?: boolean;
  memoryDb?: LocalDatabaseSchema;
};

export function resolveDatabaseUrl(): string | null {
  const candidates = [
    process.env.DATABASE_URL_POOLED,
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.PRISMA_DATABASE_URL,
  ]
    .map(v => (v ? v.trim() : ''))
    .filter(Boolean);

  // Prefer direct/pooled postgres:// or postgresql:// connection string for PrismaClient
  const pgUrl = candidates.find(
    u => u.startsWith('postgresql://') || u.startsWith('postgres://')
  );
  if (pgUrl) {
    process.env.DATABASE_URL = pgUrl;
    return pgUrl;
  }
  if (candidates[0]) {
    process.env.DATABASE_URL = candidates[0];
    return candidates[0];
  }
  return null;
}

export function getPrisma(): PrismaClient | null {
  const dbUrl = resolveDatabaseUrl();
  if (!dbUrl) return null;

  // Standard PrismaClient requires postgresql:// or postgres:// protocol
  if (!dbUrl.startsWith('postgresql://') && !dbUrl.startsWith('postgres://')) {
    return null;
  }

  if (!globalForDb.prisma) {
    globalForDb.prisma = new PrismaClient({
      datasources: {
        db: { url: dbUrl },
      },
    });
  }
  return globalForDb.prisma;
}

const LOCAL_DB_PATH = path.resolve(process.cwd(), '.data', 'db.json');

function createInitialLocalDb(): LocalDatabaseSchema {
  return {
    admins: [
      {
        id: 'admin-1',
        email: DEFAULT_ADMIN_EMAIL,
        name: DEFAULT_ADMIN_NAME,
        role: 'Owner',
        passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
      },
    ],
    products: structuredClone(seedProducts),
    customers: structuredClone(seedCustomers),
    orders: structuredClone(seedOrders),
    content: {
      blocks: structuredClone(defaultBlocks),
      banners: structuredClone(defaultBanners),
      faqs: structuredClone(defaultFaqs),
      contactInfo: structuredClone(defaultContactInfo),
      categories: structuredClone(defaultCategories),
      bankDetails: structuredClone(defaultBankDetails),
    },
  };
}

function readLocalDb(): LocalDatabaseSchema {
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as LocalDatabaseSchema;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.admins)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to memory if read fails
  }

  if (!globalForDb.memoryDb) {
    globalForDb.memoryDb = createInitialLocalDb();
    writeLocalDb(globalForDb.memoryDb);
  }
  return globalForDb.memoryDb;
}

function writeLocalDb(data: LocalDatabaseSchema): void {
  globalForDb.memoryDb = data;
  try {
    const dir = path.dirname(LOCAL_DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // Ignore on read-only serverless filesystems
  }
}

async function ensurePrismaSchemaAndSeed(prisma: PrismaClient): Promise<void> {
  if (globalForDb.prismaSeeded) return;

  // Ensure tables exist in PostgreSQL even if `prisma db push` wasn't run manually
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "AdminUser" (
      "id" TEXT NOT NULL,
      "email" TEXT NOT NULL,
      "name" TEXT NOT NULL DEFAULT 'Admin User',
      "role" TEXT NOT NULL DEFAULT 'Owner',
      "passwordHash" TEXT NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
    );
  `);
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "AdminUser_email_key" ON "AdminUser"("email");
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Product" (
      "id" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "subtitle" TEXT NOT NULL DEFAULT '',
      "description" TEXT NOT NULL DEFAULT '',
      "category" TEXT NOT NULL,
      "subcategory" TEXT NOT NULL DEFAULT '',
      "fabric" TEXT NOT NULL DEFAULT '',
      "season" TEXT NOT NULL DEFAULT 'All',
      "status" TEXT NOT NULL DEFAULT 'active',
      "price" INTEGER NOT NULL,
      "compareAtPrice" INTEGER,
      "images" JSONB NOT NULL DEFAULT '[]',
      "colors" JSONB NOT NULL DEFAULT '[]',
      "sizes" JSONB NOT NULL DEFAULT '[]',
      "stock" INTEGER NOT NULL DEFAULT 0,
      "isNew" BOOLEAN NOT NULL DEFAULT false,
      "isSale" BOOLEAN NOT NULL DEFAULT false,
      "publishedAt" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
    );
  `);
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "Product_slug_key" ON "Product"("slug");
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Customer" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "phone" TEXT NOT NULL,
      "email" TEXT,
      "city" TEXT,
      "totalOrders" INTEGER NOT NULL DEFAULT 0,
      "totalSpent" INTEGER NOT NULL DEFAULT 0,
      "lastOrderAt" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
    );
  `);
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "Customer_phone_key" ON "Customer"("phone");
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Order" (
      "id" TEXT NOT NULL,
      "orderNumber" TEXT NOT NULL,
      "customerId" TEXT NOT NULL,
      "items" JSONB NOT NULL,
      "subtotal" INTEGER NOT NULL,
      "discount" INTEGER NOT NULL DEFAULT 0,
      "shipping" INTEGER NOT NULL DEFAULT 0,
      "total" INTEGER NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'pending',
      "paymentStatus" TEXT NOT NULL DEFAULT 'unpaid',
      "paymentMethod" TEXT NOT NULL DEFAULT 'cod',
      "shippingAddress" JSONB NOT NULL,
      "notes" TEXT,
      "paymentScreenshot" TEXT,
      "seenAt" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Order_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "Order_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "Order_orderNumber_key" ON "Order"("orderNumber");
  `);
  await prisma.$executeRawUnsafe(`ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paymentScreenshot" TEXT;`);
  await prisma.$executeRawUnsafe(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'Order' AND column_name = 'seenAt'
      ) THEN
        ALTER TABLE "Order" ADD COLUMN "seenAt" TIMESTAMP(3);
        UPDATE "Order" SET "seenAt" = "updatedAt" WHERE "status" <> 'pending';
      END IF;
    END $$;
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "SiteContent" (
      "id" TEXT NOT NULL DEFAULT 'default',
      "blocks" JSONB NOT NULL,
      "banners" JSONB NOT NULL,
      "faqs" JSONB,
      "contactInfo" JSONB,
      "categories" JSONB,
      "bankDetails" JSONB,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "SiteContent_pkey" PRIMARY KEY ("id")
    );
  `);
  await prisma.$executeRawUnsafe(`ALTER TABLE "SiteContent" ADD COLUMN IF NOT EXISTS "faqs" JSONB;`);
  await prisma.$executeRawUnsafe(`ALTER TABLE "SiteContent" ADD COLUMN IF NOT EXISTS "contactInfo" JSONB;`);
  await prisma.$executeRawUnsafe(`ALTER TABLE "SiteContent" ADD COLUMN IF NOT EXISTS "categories" JSONB;`);
  await prisma.$executeRawUnsafe(`ALTER TABLE "SiteContent" ADD COLUMN IF NOT EXISTS "bankDetails" JSONB;`);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "ContactMessage" (
      "id" TEXT NOT NULL,
      "topic" TEXT NOT NULL DEFAULT 'General Inquiry',
      "name" TEXT NOT NULL,
      "email" TEXT NOT NULL,
      "phone" TEXT,
      "orderNumber" TEXT,
      "message" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'new',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
    );
  `);

  // Seed default Admin User if none exists
  const adminCount = await prisma.adminUser.count();
  if (adminCount === 0) {
    await prisma.adminUser.create({
      data: {
        email: DEFAULT_ADMIN_EMAIL,
        name: DEFAULT_ADMIN_NAME,
        role: 'Owner',
        passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
      },
    });
  }

  // Seed SiteContent if not present
  const contentRecord = await prisma.siteContent.findUnique({ where: { id: 'default' } });
  if (!contentRecord) {
    await prisma.siteContent.create({
      data: {
        id: 'default',
        blocks: defaultBlocks as any,
        banners: defaultBanners as any,
        faqs: defaultFaqs as any,
        contactInfo: defaultContactInfo as any,
        categories: defaultCategories as any,
        bankDetails: defaultBankDetails as any,
      },
    });
  }

  globalForDb.prismaSeeded = true;
}

function mapPrismaProduct(row: any): ProductData {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle || '',
    description: row.description || '',
    category: row.category,
    subcategory: row.subcategory || '',
    fabric: row.fabric || '',
    season: row.season || 'All',
    status: (row.status as ProductData['status']) || 'active',
    price: row.price,
    compareAtPrice: row.compareAtPrice ?? undefined,
    images: Array.isArray(row.images) ? row.images : [],
    colors: Array.isArray(row.colors) ? row.colors : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    stock: row.stock,
    isNew: Boolean(row.isNew),
    isSale: Boolean(row.isSale),
    publishedAt: row.publishedAt || row.createdAt?.toISOString?.()?.split('T')[0],
  };
}

function mapPrismaCustomer(row: any): CustomerData {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email ?? undefined,
    city: row.city ?? undefined,
    totalOrders: row.totalOrders,
    totalSpent: row.totalSpent,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
    lastOrderAt: row.lastOrderAt ?? undefined,
  };
}

function mapPrismaOrder(row: any): OrderData {
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    customer: mapPrismaCustomer(row.customer),
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: row.subtotal,
    discount: row.discount,
    shipping: row.shipping,
    total: row.total,
    status: row.status as OrderData['status'],
    paymentStatus: row.paymentStatus as OrderData['paymentStatus'],
    paymentMethod: row.paymentMethod as OrderData['paymentMethod'],
    shippingAddress: row.shippingAddress as OrderData['shippingAddress'],
    notes: row.notes ?? undefined,
    paymentScreenshot: row.paymentScreenshot ?? undefined,
    seenAt: row.seenAt instanceof Date ? row.seenAt.toISOString() : row.seenAt ? String(row.seenAt) : null,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt),
  };
}

export const db = {
  async findAdminByEmail(email: string): Promise<AdminAccount | null> {
    const normalized = email.trim().toLowerCase();
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const admin = await prisma.adminUser.findUnique({ where: { email: normalized } });
        if (admin) return admin;
      } catch (err) {
        console.warn('Prisma findAdminByEmail failed, falling back to local DB:', err);
      }
    }
    const local = readLocalDb();
    return local.admins.find(a => a.email.toLowerCase() === normalized) || null;
  },

  async findAdminById(id: string): Promise<AdminAccount | null> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const admin = await prisma.adminUser.findUnique({ where: { id } });
        if (admin) return admin;
      } catch (err) {
        console.warn('Prisma findAdminById failed, falling back to local DB:', err);
      }
    }
    const local = readLocalDb();
    return local.admins.find(a => a.id === id) || local.admins[0] || null;
  },

  async updateAdmin(id: string, updates: { email?: string; name?: string; passwordHash?: string }): Promise<AdminAccount | null> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const updated = await prisma.adminUser.update({
          where: { id },
          data: {
            ...(updates.email ? { email: updates.email.trim().toLowerCase() } : {}),
            ...(updates.name ? { name: updates.name.trim() } : {}),
            ...(updates.passwordHash ? { passwordHash: updates.passwordHash } : {}),
          },
        });
        return updated;
      } catch (err) {
        console.warn('Prisma updateAdmin failed, falling back to local DB:', err);
      }
    }
    const local = readLocalDb();
    const idx = local.admins.findIndex(a => a.id === id);
    const targetIdx = idx === -1 ? 0 : idx;
    if (!local.admins[targetIdx]) return null;
    if (updates.email) local.admins[targetIdx].email = updates.email.trim().toLowerCase();
    if (updates.name) local.admins[targetIdx].name = updates.name.trim();
    if (updates.passwordHash) local.admins[targetIdx].passwordHash = updates.passwordHash;
    writeLocalDb(local);
    return local.admins[targetIdx];
  },

  async getProducts(): Promise<ProductData[]> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const rows = await prisma.product.findMany({ orderBy: { createdAt: 'desc' } });
        return rows.map(mapPrismaProduct);
      } catch (err) {
        console.warn('Prisma getProducts failed, falling back to local DB:', err);
      }
    }
    return readLocalDb().products;
  },

  async createProduct(input: Omit<ProductData, 'id'> & { id?: string }): Promise<ProductData> {
    const baseSlug = (input.slug || input.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `product-${Date.now()}`;

    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
        const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
        const created = await prisma.product.create({
          data: {
            slug: finalSlug,
            title: input.title,
            subtitle: input.subtitle || '',
            description: input.description || '',
            category: input.category,
            subcategory: input.subcategory || '',
            fabric: input.fabric || '',
            season: input.season || 'All',
            status: input.status || 'active',
            price: Number(input.price) || 0,
            compareAtPrice: input.compareAtPrice ? Number(input.compareAtPrice) : null,
            images: (input.images?.length ? input.images : ['/images/img-kurta.jfif']) as any,
            colors: (input.colors?.length ? input.colors : [{ name: 'Default', hex: '#F6F1E9' }]) as any,
            sizes: (Array.isArray(input.sizes) ? input.sizes : ['XS', 'S', 'M', 'L', 'XL']) as any,
            stock: Number(input.stock) || 0,
            isNew: Boolean(input.isNew),
            isSale: Boolean(input.isSale),
            publishedAt: input.publishedAt || new Date().toISOString().split('T')[0],
          },
        });
        return mapPrismaProduct(created);
      } catch (err) {
        console.warn('Prisma createProduct failed, falling back to local DB:', err);
      }
    }

    const local = readLocalDb();
    const slugExists = local.products.some(p => p.slug === baseSlug);
    const finalSlug = slugExists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const newProduct: ProductData = {
      id: input.id || `p${Date.now()}`,
      slug: finalSlug,
      title: input.title,
      subtitle: input.subtitle || '',
      description: input.description || '',
      category: input.category,
      subcategory: input.subcategory || '',
      fabric: input.fabric || '',
      season: input.season || 'All',
      status: input.status || 'active',
      price: Number(input.price) || 0,
      compareAtPrice: input.compareAtPrice ? Number(input.compareAtPrice) : undefined,
      images: input.images?.length ? input.images : ['/images/img-kurta.jfif'],
      colors: input.colors?.length ? input.colors : [{ name: 'Default', hex: '#F6F1E9' }],
      sizes: Array.isArray(input.sizes) ? input.sizes : ['XS', 'S', 'M', 'L', 'XL'],
      stock: Number(input.stock) || 0,
      isNew: Boolean(input.isNew),
      isSale: Boolean(input.isSale),
      publishedAt: input.publishedAt || new Date().toISOString().split('T')[0],
    };
    local.products.unshift(newProduct);
    writeLocalDb(local);
    return newProduct;
  },

  async updateProduct(id: string, updates: Partial<ProductData>): Promise<ProductData | null> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const data: Record<string, any> = {};
        if (updates.title !== undefined) data.title = updates.title;
        if (updates.slug !== undefined) data.slug = updates.slug;
        if (updates.subtitle !== undefined) data.subtitle = updates.subtitle;
        if (updates.description !== undefined) data.description = updates.description;
        if (updates.category !== undefined) data.category = updates.category;
        if (updates.subcategory !== undefined) data.subcategory = updates.subcategory;
        if (updates.fabric !== undefined) data.fabric = updates.fabric;
        if (updates.season !== undefined) data.season = updates.season;
        if (updates.status !== undefined) data.status = updates.status;
        if (updates.price !== undefined) data.price = Number(updates.price) || 0;
        if ('compareAtPrice' in updates) {
          data.compareAtPrice = updates.compareAtPrice ? Number(updates.compareAtPrice) : null;
        }
        if (updates.images !== undefined) data.images = updates.images;
        if (updates.colors !== undefined) data.colors = updates.colors;
        if (updates.sizes !== undefined) data.sizes = updates.sizes;
        if (updates.stock !== undefined) data.stock = Number(updates.stock) || 0;
        if (updates.isNew !== undefined) data.isNew = Boolean(updates.isNew);
        if (updates.isSale !== undefined) data.isSale = Boolean(updates.isSale);

        const updated = await prisma.product.update({
          where: { id },
          data,
        });
        return mapPrismaProduct(updated);
      } catch (err) {
        console.warn('Prisma updateProduct failed, falling back to local DB:', err);
      }
    }

    const local = readLocalDb();
    const idx = local.products.findIndex(p => p.id === id);
    if (idx === -1) return null;
    local.products[idx] = { ...local.products[idx], ...updates };
    writeLocalDb(local);
    return local.products[idx];
  },

  async deleteProduct(id: string): Promise<boolean> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        await prisma.product.delete({ where: { id } });
        return true;
      } catch (err) {
        console.warn('Prisma deleteProduct failed, falling back to local DB:', err);
      }
    }
    const local = readLocalDb();
    const initialLen = local.products.length;
    local.products = local.products.filter(p => p.id !== id);
    writeLocalDb(local);
    return local.products.length < initialLen;
  },

  async getOrders(): Promise<OrderData[]> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const rows = await prisma.order.findMany({
          include: { customer: true },
          orderBy: { createdAt: 'desc' },
        });
        return rows.map(mapPrismaOrder);
      } catch (err) {
        console.warn('Prisma getOrders failed, falling back to local DB:', err);
      }
    }
    return readLocalDb().orders;
  },

  async createOrder(orderInput: {
    customer: { name: string; phone: string; email?: string; city?: string };
    items: OrderData['items'];
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
    paymentMethod: OrderData['paymentMethod'];
    shippingAddress: OrderData['shippingAddress'];
    notes?: string;
    paymentScreenshot?: string;
  }): Promise<{ order: OrderData; customer: CustomerData }> {
    const orderNum = `NC-2026-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const nowIso = new Date().toISOString();
    const initialPaymentStatus: OrderData['paymentStatus'] =
      orderInput.paymentMethod === 'bank_transfer' ? 'pending_verification' : 'unpaid';

    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const existingCustomer = await prisma.customer.findUnique({
          where: { phone: orderInput.customer.phone },
        });

        const customerRow = existingCustomer
          ? await prisma.customer.update({
            where: { id: existingCustomer.id },
            data: {
              name: orderInput.customer.name,
              email: orderInput.customer.email || existingCustomer.email,
              city: orderInput.customer.city || existingCustomer.city,
              totalOrders: { increment: 1 },
              totalSpent: { increment: orderInput.total },
              lastOrderAt: nowIso.split('T')[0],
            },
          })
          : await prisma.customer.create({
            data: {
              name: orderInput.customer.name,
              phone: orderInput.customer.phone,
              email: orderInput.customer.email || null,
              city: orderInput.customer.city || null,
              totalOrders: 1,
              totalSpent: orderInput.total,
              lastOrderAt: nowIso.split('T')[0],
            },
          });

        for (const item of orderInput.items) {
          if (item.product?.id) {
            await prisma.product.updateMany({
              where: { id: item.product.id },
              data: { stock: { decrement: item.quantity } },
            });
          }
        }

        const createdOrder = await prisma.order.create({
          data: {
            orderNumber: orderNum,
            customerId: customerRow.id,
            items: orderInput.items as any,
            subtotal: orderInput.subtotal,
            discount: orderInput.discount,
            shipping: orderInput.shipping,
            total: orderInput.total,
            status: 'pending',
            paymentStatus: initialPaymentStatus,
            paymentMethod: orderInput.paymentMethod,
            shippingAddress: orderInput.shippingAddress as any,
            notes: orderInput.notes || null,
            paymentScreenshot: orderInput.paymentScreenshot || null,
            seenAt: null,
          },
          include: { customer: true },
        });

        return {
          order: mapPrismaOrder(createdOrder),
          customer: mapPrismaCustomer(customerRow),
        };
      } catch (err) {
        console.warn('Prisma createOrder failed, falling back to local DB:', err);
      }
    }

    const local = readLocalDb();
    let cust = local.customers.find(c => c.phone === orderInput.customer.phone);
    if (cust) {
      cust.name = orderInput.customer.name;
      if (orderInput.customer.email) cust.email = orderInput.customer.email;
      if (orderInput.customer.city) cust.city = orderInput.customer.city;
      cust.totalOrders += 1;
      cust.totalSpent += orderInput.total;
      cust.lastOrderAt = nowIso.split('T')[0];
    } else {
      cust = {
        id: `c${Date.now()}`,
        name: orderInput.customer.name,
        phone: orderInput.customer.phone,
        email: orderInput.customer.email,
        city: orderInput.customer.city,
        totalOrders: 1,
        totalSpent: orderInput.total,
        createdAt: nowIso.split('T')[0],
        lastOrderAt: nowIso.split('T')[0],
      };
      local.customers.unshift(cust);
    }

    for (const item of orderInput.items) {
      const prod = local.products.find(p => p.id === item.product.id);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
      }
    }

    const newOrder: OrderData = {
      id: `o${Date.now()}`,
      orderNumber: orderNum,
      customer: cust,
      items: orderInput.items,
      subtotal: orderInput.subtotal,
      discount: orderInput.discount,
      shipping: orderInput.shipping,
      total: orderInput.total,
      status: 'pending',
      paymentStatus: initialPaymentStatus,
      paymentMethod: orderInput.paymentMethod,
      shippingAddress: orderInput.shippingAddress,
      notes: orderInput.notes,
      paymentScreenshot: orderInput.paymentScreenshot || undefined,
      seenAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    local.orders.unshift(newOrder);
    writeLocalDb(local);
    return { order: newOrder, customer: cust };
  },

  async updateOrderStatus(
    orderId: string,
    status?: OrderData['status'],
    paymentStatus?: OrderData['paymentStatus'],
    seen?: boolean
  ): Promise<OrderData | null> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const existing = await prisma.order.findUnique({ where: { id: orderId } });
        if (!existing) return null;
        const nextPaymentStatus =
          paymentStatus ??
          (status === 'delivered' && existing.paymentStatus === 'unpaid' ? 'paid' : undefined);
        const shouldMarkSeen = Boolean(seen || status || paymentStatus);
        const nextSeenAt = shouldMarkSeen && !existing.seenAt ? new Date() : undefined;
        const updated = await prisma.order.update({
          where: { id: orderId },
          data: {
            ...(status ? { status } : {}),
            ...(nextPaymentStatus ? { paymentStatus: nextPaymentStatus } : {}),
            ...(nextSeenAt ? { seenAt: nextSeenAt } : {}),
          },
          include: { customer: true },
        });
        return mapPrismaOrder(updated);
      } catch (err) {
        console.warn('Prisma updateOrderStatus failed, falling back to local DB:', err);
      }
    }

    const local = readLocalDb();
    const idx = local.orders.findIndex(o => o.id === orderId);
    if (idx === -1) return null;
    if (status) {
      local.orders[idx].status = status;
    }
    if (paymentStatus) {
      local.orders[idx].paymentStatus = paymentStatus;
    } else if (status === 'delivered' && local.orders[idx].paymentStatus === 'unpaid') {
      local.orders[idx].paymentStatus = 'paid';
    }
    const nowIso = new Date().toISOString();
    if ((seen || status || paymentStatus) && !local.orders[idx].seenAt) {
      local.orders[idx].seenAt = nowIso;
    }
    local.orders[idx].updatedAt = nowIso;
    writeLocalDb(local);
    return local.orders[idx];
  },

  async markOrdersSeen(orderIds?: string[]): Promise<OrderData[]> {
    const now = new Date();
    const nowIso = now.toISOString();
    const ids = Array.isArray(orderIds) ? orderIds.filter(Boolean) : [];
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        await prisma.order.updateMany({
          where: {
            ...(ids.length > 0 ? { id: { in: ids } } : {}),
            seenAt: null,
          },
          data: { seenAt: now },
        });
        const rows = await prisma.order.findMany({
          include: { customer: true },
          orderBy: { createdAt: 'desc' },
        });
        return rows.map(mapPrismaOrder);
      } catch (err) {
        console.warn('Prisma markOrdersSeen failed, falling back to local DB:', err);
      }
    }

    const local = readLocalDb();
    const targetSet = ids.length > 0 ? new Set(ids) : null;
    let changed = false;
    local.orders = local.orders.map(order => {
      const shouldMark = targetSet ? targetSet.has(order.id) : !order.seenAt;
      if (shouldMark && !order.seenAt) {
        changed = true;
        return { ...order, seenAt: nowIso };
      }
      return order;
    });
    if (changed) {
      writeLocalDb(local);
    }
    return local.orders;
  },

  async deleteOrder(orderId: string): Promise<boolean> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const existing = await prisma.order.findUnique({ where: { id: orderId } });
        if (!existing) return false;
        await prisma.order.delete({ where: { id: orderId } });

        const remaining = await prisma.order.findMany({
          where: { customerId: existing.customerId },
          orderBy: { createdAt: 'desc' },
          select: { total: true, createdAt: true },
        });
        await prisma.customer.update({
          where: { id: existing.customerId },
          data: {
            totalOrders: remaining.length,
            totalSpent: remaining.reduce((sum, o) => sum + o.total, 0),
            lastOrderAt: remaining[0] ? remaining[0].createdAt.toISOString().split('T')[0] : null,
          },
        });
        return true;
      } catch (err) {
        console.warn('Prisma deleteOrder failed, falling back to local DB:', err);
      }
    }

    const local = readLocalDb();
    const target = local.orders.find(o => o.id === orderId);
    if (!target) return false;
    local.orders = local.orders.filter(o => o.id !== orderId);

    const cust = local.customers.find(
      c => c.id === target.customer?.id || (target.customer?.phone && c.phone === target.customer.phone)
    );
    if (cust) {
      const remaining = local.orders.filter(
        o => o.customer?.id === cust.id || (cust.phone && o.customer?.phone === cust.phone)
      );
      cust.totalOrders = remaining.length;
      cust.totalSpent = remaining.reduce((sum, o) => sum + o.total, 0);
      cust.lastOrderAt = remaining[0]?.createdAt ? remaining[0].createdAt.split('T')[0] : undefined;
    }

    writeLocalDb(local);
    return true;
  },

  async getCustomers(): Promise<CustomerData[]> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const rows = await prisma.customer.findMany({ orderBy: { createdAt: 'desc' } });
        return rows.map(mapPrismaCustomer);
      } catch (err) {
        console.warn('Prisma getCustomers failed, falling back to local DB:', err);
      }
    }
    return readLocalDb().customers;
  },

  async getContent(): Promise<SiteContentData> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const record = await prisma.siteContent.findUnique({ where: { id: 'default' } });
        if (record) {
          return {
            blocks: Array.isArray(record.blocks) ? (record.blocks as unknown as ContentBlockData[]) : defaultBlocks,
            banners: Array.isArray(record.banners) ? (record.banners as unknown as BannerItemData[]) : defaultBanners,
            faqs: Array.isArray(record.faqs) ? (record.faqs as unknown as FaqItemData[]) : defaultFaqs,
            contactInfo: {
              ...defaultContactInfo,
              ...(record.contactInfo && typeof record.contactInfo === 'object' ? (record.contactInfo as Partial<ContactInfoData>) : {}),
            },
            categories: Array.isArray((record as any).categories)
              ? ((record as any).categories as StoreCategoryData[])
              : defaultCategories,
            bankDetails: {
              ...defaultBankDetails,
              ...((record as any).bankDetails && typeof (record as any).bankDetails === 'object'
                ? ((record as any).bankDetails as Partial<BankDetailsData>)
                : {}),
            },
          };
        }
      } catch (err) {
        console.warn('Prisma getContent failed, falling back to local DB:', err);
      }
    }
    const localContent = readLocalDb().content;
    return {
      blocks: Array.isArray(localContent.blocks) ? localContent.blocks : defaultBlocks,
      banners: Array.isArray(localContent.banners) ? localContent.banners : defaultBanners,
      faqs: Array.isArray(localContent.faqs) ? localContent.faqs : defaultFaqs,
      contactInfo: {
        ...defaultContactInfo,
        ...(localContent.contactInfo || {}),
      },
      categories: Array.isArray(localContent.categories) ? localContent.categories : defaultCategories,
      bankDetails: {
        ...defaultBankDetails,
        ...(localContent.bankDetails || {}),
      },
    };
  },

  async updateContent(content: Partial<SiteContentData>): Promise<SiteContentData> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const existing = await prisma.siteContent.findUnique({ where: { id: 'default' } });
        const nextBlocks = content.blocks ?? (existing?.blocks as any) ?? defaultBlocks;
        const nextBanners = content.banners ?? (existing?.banners as any) ?? defaultBanners;
        const nextFaqs = content.faqs ?? (Array.isArray(existing?.faqs) ? existing?.faqs : defaultFaqs);
        const prevCategories: StoreCategoryData[] = Array.isArray((existing as any)?.categories)
          ? ((existing as any).categories as StoreCategoryData[])
          : defaultCategories;
        const nextCategories: StoreCategoryData[] = content.categories ?? prevCategories;

        // If an existing category changed its name, keep existing products linked cleanly
        if (Array.isArray(content.categories)) {
          for (const nextCat of content.categories) {
            const oldCat = prevCategories.find(c => c.id === nextCat.id);
            if (oldCat && oldCat.name && nextCat.name && oldCat.name !== nextCat.name) {
              await prisma.product.updateMany({
                where: { subcategory: oldCat.name },
                data: { subcategory: nextCat.name },
              });
            }
          }
        }

        const existingContact = existing?.contactInfo && typeof existing.contactInfo === 'object'
          ? (existing.contactInfo as Partial<ContactInfoData>)
          : {};
        const nextContactInfo: ContactInfoData = {
          ...defaultContactInfo,
          ...existingContact,
          ...(content.contactInfo || {}),
        };
        const existingBankDetails =
          (existing as any)?.bankDetails && typeof (existing as any).bankDetails === 'object'
            ? ((existing as any).bankDetails as Partial<BankDetailsData>)
            : {};
        const nextBankDetails: BankDetailsData = {
          ...defaultBankDetails,
          ...existingBankDetails,
          ...(content.bankDetails || {}),
        };
        const updated = await prisma.siteContent.upsert({
          where: { id: 'default' },
          create: {
            id: 'default',
            blocks: nextBlocks,
            banners: nextBanners,
            faqs: nextFaqs as any,
            contactInfo: nextContactInfo as any,
            categories: nextCategories as any,
            bankDetails: nextBankDetails as any,
          },
          update: {
            blocks: nextBlocks,
            banners: nextBanners,
            faqs: nextFaqs as any,
            contactInfo: nextContactInfo as any,
            categories: nextCategories as any,
            bankDetails: nextBankDetails as any,
          },
        });
        return {
          blocks: updated.blocks as unknown as ContentBlockData[],
          banners: updated.banners as unknown as BannerItemData[],
          faqs: Array.isArray(updated.faqs) ? (updated.faqs as unknown as FaqItemData[]) : defaultFaqs,
          contactInfo: {
            ...defaultContactInfo,
            ...(updated.contactInfo && typeof updated.contactInfo === 'object' ? (updated.contactInfo as Partial<ContactInfoData>) : {}),
          },
          categories: Array.isArray((updated as any).categories)
            ? ((updated as any).categories as StoreCategoryData[])
            : defaultCategories,
          bankDetails: {
            ...defaultBankDetails,
            ...((updated as any).bankDetails && typeof (updated as any).bankDetails === 'object'
              ? ((updated as any).bankDetails as Partial<BankDetailsData>)
              : {}),
          },
        };
      } catch (err) {
        console.warn('Prisma updateContent failed, falling back to local DB:', err);
      }
    }

    const local = readLocalDb();
    const prevCategories = Array.isArray(local.content.categories) ? local.content.categories : defaultCategories;
    if (content.blocks) local.content.blocks = content.blocks;
    if (content.banners) local.content.banners = content.banners;
    if (content.faqs !== undefined) local.content.faqs = content.faqs;
    if (content.categories !== undefined) {
      for (const nextCat of content.categories) {
        const oldCat = prevCategories.find(c => c.id === nextCat.id);
        if (oldCat && oldCat.name && nextCat.name && oldCat.name !== nextCat.name) {
          local.products = local.products.map(p =>
            p.subcategory === oldCat.name ? { ...p, subcategory: nextCat.name } : p
          );
        }
      }
      local.content.categories = content.categories;
    }
    if (content.contactInfo) {
      local.content.contactInfo = {
        ...defaultContactInfo,
        ...(local.content.contactInfo || {}),
        ...content.contactInfo,
      };
    }
    if (content.bankDetails) {
      local.content.bankDetails = {
        ...defaultBankDetails,
        ...(local.content.bankDetails || {}),
        ...content.bankDetails,
      };
    }
    writeLocalDb(local);
    return {
      blocks: local.content.blocks,
      banners: local.content.banners,
      faqs: Array.isArray(local.content.faqs) ? local.content.faqs : defaultFaqs,
      contactInfo: {
        ...defaultContactInfo,
        ...(local.content.contactInfo || {}),
      },
      categories: Array.isArray(local.content.categories) ? local.content.categories : defaultCategories,
      bankDetails: {
        ...defaultBankDetails,
        ...(local.content.bankDetails || {}),
      },
    };
  },

  async trackOrder(orderNumber: string, phone?: string): Promise<OrderData | null> {
    const normalizedOrder = orderNumber.trim().toUpperCase();
    if (!normalizedOrder) return null;

    const normalizePhoneDigits = (val?: string) => {
      const digits = (val || '').replace(/\D/g, '');
      return digits.length >= 9 ? digits.slice(-10) : digits;
    };
    const requestedPhone = normalizePhoneDigits(phone);

    const matchesPhone = (order: OrderData) => {
      if (!requestedPhone) return true;
      const custDigits = normalizePhoneDigits(order.customer?.phone);
      const shipDigits = normalizePhoneDigits(order.shippingAddress?.phone);
      return custDigits === requestedPhone || shipDigits === requestedPhone;
    };

    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const row = await prisma.order.findFirst({
          where: {
            orderNumber: { equals: normalizedOrder, mode: 'insensitive' },
          },
          include: { customer: true },
        });
        if (row) {
          const mapped = mapPrismaOrder(row);
          return matchesPhone(mapped) ? mapped : null;
        }
        return null;
      } catch (err) {
        console.warn('Prisma trackOrder failed, falling back to local DB:', err);
      }
    }

    const local = readLocalDb();
    const found = local.orders.find(
      o => o.orderNumber.trim().toUpperCase() === normalizedOrder
    );
    if (!found) return null;
    return matchesPhone(found) ? found : null;
  },

  async createContactMessage(input: {
    topic?: string;
    name: string;
    email: string;
    phone?: string;
    orderNumber?: string;
    message: string;
  }): Promise<ContactMessageData> {
    const nowIso = new Date().toISOString();
    const record: ContactMessageData = {
      id: `msg-${Date.now()}`,
      topic: input.topic || 'General Inquiry',
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone?.trim() || undefined,
      orderNumber: input.orderNumber?.trim() || undefined,
      message: input.message.trim(),
      status: 'new',
      createdAt: nowIso,
    };

    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const created = await prisma.contactMessage.create({
          data: {
            topic: record.topic,
            name: record.name,
            email: record.email,
            phone: record.phone ?? null,
            orderNumber: record.orderNumber ?? null,
            message: record.message,
            status: 'new',
          },
        });
        return {
          id: created.id,
          topic: created.topic,
          name: created.name,
          email: created.email,
          phone: created.phone || undefined,
          orderNumber: created.orderNumber || undefined,
          message: created.message,
          status: created.status,
          createdAt: created.createdAt instanceof Date ? created.createdAt.toISOString() : nowIso,
        };
      } catch (err) {
        console.warn('Prisma createContactMessage failed, falling back to local DB:', err);
      }
    }

    const local = readLocalDb();
    local.messages = local.messages || [];
    local.messages.unshift(record);
    writeLocalDb(local);
    return record;
  },

  async getContactMessages(): Promise<ContactMessageData[]> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const rows = await prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' } });
        return rows.map(row => ({
          id: row.id,
          topic: row.topic,
          name: row.name,
          email: row.email,
          phone: row.phone || undefined,
          orderNumber: row.orderNumber || undefined,
          message: row.message,
          status: row.status,
          createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
        }));
      } catch (err) {
        console.warn('Prisma getContactMessages failed, falling back to local DB:', err);
      }
    }
    return readLocalDb().messages || [];
  },

  async updateContactMessageStatus(id: string, status: string): Promise<ContactMessageData | null> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        const updated = await prisma.contactMessage.update({
          where: { id },
          data: { status },
        });
        return {
          id: updated.id,
          topic: updated.topic,
          name: updated.name,
          email: updated.email,
          phone: updated.phone || undefined,
          orderNumber: updated.orderNumber || undefined,
          message: updated.message,
          status: updated.status,
          createdAt: updated.createdAt instanceof Date ? updated.createdAt.toISOString() : String(updated.createdAt),
        };
      } catch (err) {
        console.warn('Prisma updateContactMessageStatus failed, falling back to local DB:', err);
      }
    }
    const local = readLocalDb();
    local.messages = local.messages || [];
    const idx = local.messages.findIndex(m => m.id === id);
    if (idx === -1) return null;
    local.messages[idx].status = status;
    writeLocalDb(local);
    return local.messages[idx];
  },

  async deleteContactMessage(id: string): Promise<boolean> {
    const prisma = getPrisma();
    if (prisma) {
      try {
        await ensurePrismaSchemaAndSeed(prisma);
        await prisma.contactMessage.delete({ where: { id } });
        return true;
      } catch (err) {
        console.warn('Prisma deleteContactMessage failed, falling back to local DB:', err);
      }
    }
    const local = readLocalDb();
    const prevLen = (local.messages || []).length;
    local.messages = (local.messages || []).filter(m => m.id !== id);
    writeLocalDb(local);
    return local.messages.length < prevLen;
  },
};

// ============================================================================
// 4. HTTP / Serverless API Request Handler
// ============================================================================

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function parseJsonBody(req: IncomingMessage & { body?: any }): Promise<any> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? JSON.parse(req.body) : {};
    }
    if (Buffer.isBuffer(req.body)) {
      const str = req.body.toString('utf8').trim();
      return str ? JSON.parse(str) : {};
    }
    return req.body;
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function getAuthenticatedAdmin(req: IncomingMessage): AdminTokenPayload | null {
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];
  const headerVal = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!headerVal || !headerVal.startsWith('Bearer ')) return null;
  const token = headerVal.slice('Bearer '.length).trim();
  return verifyToken(token);
}

function resolveApiPath(req: IncomingMessage & { query?: Record<string, any> }): string {
  // Check Vercel query param first if rewritten
  const queryPath = req.query?.__path;
  if (queryPath) {
    const joined = Array.isArray(queryPath) ? queryPath.join('/') : String(queryPath);
    return `/api/${joined.replace(/^\/+/, '')}`;
  }
  const rawUrl = req.url || '/api';
  const parsed = new URL(rawUrl, 'http://localhost');
  const rewrittenPath = parsed.searchParams.get('__path');
  if (rewrittenPath) {
    return `/api/${rewrittenPath.replace(/^\/+/, '')}`;
  }
  return parsed.pathname;
}

/**
 * Uploads a compressed image data URL to ImgBB or Catbox CDN, falling back to inline dataUrl.
 */
async function uploadImageDataUrl(
  dataUrl: string,
  filenamePrefix: string
): Promise<{ url: string; provider: string }> {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Malformed image dataUrl.');
  }
  const mimeType = match[1];
  const base64Data = match[2];
  const ext = mimeType.includes('webp') ? 'webp' : mimeType.includes('png') ? 'png' : 'jpg';

  if (process.env.IMGBB_API_KEY) {
    try {
      const form = new URLSearchParams();
      form.append('key', process.env.IMGBB_API_KEY);
      form.append('image', base64Data);
      const imgbbRes = await fetch('https://api.imgbb.com/1/upload', {
        method: 'POST',
        body: form,
      });
      if (imgbbRes.ok) {
        const imgbbJson: any = await imgbbRes.json();
        if (imgbbJson?.data?.url) {
          return { url: imgbbJson.data.url, provider: 'imgbb' };
        }
      }
    } catch (err) {
      console.warn('ImgBB upload fallback:', err);
    }
  }

  try {
    const buffer = Buffer.from(base64Data, 'base64');
    const blob = new Blob([buffer], { type: mimeType });
    const formData = new FormData();
    formData.append('reqtype', 'fileupload');
    formData.append('fileToUpload', blob, `${filenamePrefix}-${Date.now()}.${ext}`);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const catboxRes = await fetch('https://catbox.moe/user/api.php', {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (catboxRes.ok) {
      const cdnUrl = (await catboxRes.text()).trim();
      if (cdnUrl.startsWith('https://')) {
        return { url: cdnUrl, provider: 'catbox-cdn' };
      }
    }
  } catch {
    // Fallback to optimized compressed dataUrl below
  }

  return { url: dataUrl, provider: 'optimized-inline' };
}

export async function handleApiRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();
  const pathname = resolveApiPath(req as any).replace(/\/+$/, '') || '/api';

  try {
    // Health check endpoint
    if (pathname === '/api/health' && method === 'GET') {
      const hasPrisma = Boolean(getPrisma());
      return sendJson(res, 200, { ok: true, database: hasPrisma ? 'postgresql' : 'local-fallback' });
    }

    // Image Upload endpoint (uploads compressed image to CDN or returns optimized data URL)
    if (pathname === '/api/upload' && method === 'POST') {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        return sendJson(res, 401, { error: 'Unauthorized: Admin login required.' });
      }
      const body = await parseJsonBody(req);
      const dataUrl = String(body.dataUrl || '');
      if (!dataUrl.startsWith('data:image/')) {
        return sendJson(res, 400, { error: 'Valid image dataUrl is required.' });
      }
      try {
        const result = await uploadImageDataUrl(dataUrl, 'product');
        return sendJson(res, 200, result);
      } catch {
        return sendJson(res, 400, { error: 'Malformed image dataUrl.' });
      }
    }

    // Public payment screenshot upload for Bank Transfer checkout orders
    if (pathname === '/api/orders/upload-proof' && method === 'POST') {
      const body = await parseJsonBody(req);
      const dataUrl = String(body.dataUrl || '');
      if (!dataUrl.startsWith('data:image/')) {
        return sendJson(res, 400, { error: 'Please upload a valid image screenshot.' });
      }
      if (dataUrl.length > 3_500_000) {
        return sendJson(res, 413, { error: 'Screenshot is too large. Please choose a smaller image.' });
      }
      try {
        const result = await uploadImageDataUrl(dataUrl, 'payment-proof');
        return sendJson(res, 200, result);
      } catch {
        return sendJson(res, 400, { error: 'Malformed image dataUrl.' });
      }
    }

    // 1. POST /api/auth/login
    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await parseJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!email || !password) {
        return sendJson(res, 400, { error: 'Please enter both email and password.' });
      }

      const admin = await db.findAdminByEmail(email);
      const isDefaultFallback =
        email === DEFAULT_ADMIN_EMAIL && password === DEFAULT_ADMIN_PASSWORD;

      if (!admin && !isDefaultFallback) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }

      if (admin && !verifyPassword(password, admin.passwordHash) && !isDefaultFallback) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }

      const resolvedAdmin = admin || {
        id: 'admin-1',
        email: DEFAULT_ADMIN_EMAIL,
        name: DEFAULT_ADMIN_NAME,
        role: 'Owner',
      };

      const token = signToken({
        sub: resolvedAdmin.id,
        email: resolvedAdmin.email,
        name: resolvedAdmin.name,
        role: resolvedAdmin.role,
      });

      return sendJson(res, 200, {
        token,
        admin: {
          id: resolvedAdmin.id,
          email: resolvedAdmin.email,
          name: resolvedAdmin.name,
          role: resolvedAdmin.role,
        },
      });
    }

    // 2. GET /api/auth/me
    if (pathname === '/api/auth/me' && method === 'GET') {
      const tokenPayload = getAuthenticatedAdmin(req);
      if (!tokenPayload) {
        return sendJson(res, 401, { error: 'Unauthorized' });
      }
      const admin = await db.findAdminById(tokenPayload.sub);
      return sendJson(res, 200, {
        admin: {
          id: admin?.id || tokenPayload.sub,
          email: admin?.email || tokenPayload.email,
          name: admin?.name || tokenPayload.name,
          role: admin?.role || tokenPayload.role,
        },
      });
    }

    // 3. PUT /api/auth/profile
    if (pathname === '/api/auth/profile' && method === 'PUT') {
      const tokenPayload = getAuthenticatedAdmin(req);
      if (!tokenPayload) {
        return sendJson(res, 401, { error: 'Unauthorized' });
      }
      const admin = await db.findAdminById(tokenPayload.sub);
      if (!admin) {
        return sendJson(res, 404, { error: 'Admin account not found' });
      }

      const body = await parseJsonBody(req);
      const updates: { email?: string; name?: string; passwordHash?: string } = {};

      if (body.name && String(body.name).trim()) {
        updates.name = String(body.name).trim();
      }
      if (body.email && String(body.email).trim()) {
        updates.email = String(body.email).trim().toLowerCase();
      }
      if (body.newPassword) {
        if (!body.currentPassword || !verifyPassword(String(body.currentPassword), admin.passwordHash)) {
          return sendJson(res, 400, { error: 'Current password is incorrect.' });
        }
        if (String(body.newPassword).length < 6) {
          return sendJson(res, 400, { error: 'New password must be at least 6 characters.' });
        }
        updates.passwordHash = hashPassword(String(body.newPassword));
      }

      const updated = await db.updateAdmin(admin.id, updates);
      if (!updated) {
        return sendJson(res, 500, { error: 'Failed to update profile.' });
      }

      const newToken = signToken({
        sub: updated.id,
        email: updated.email,
        name: updated.name,
        role: updated.role,
      });

      return sendJson(res, 200, {
        token: newToken,
        admin: {
          id: updated.id,
          email: updated.email,
          name: updated.name,
          role: updated.role,
        },
      });
    }

    // 4. GET /api/bootstrap
    if (pathname === '/api/bootstrap' && method === 'GET') {
      const [products, orders, customers, content] = await Promise.all([
        db.getProducts(),
        db.getOrders(),
        db.getCustomers(),
        db.getContent(),
      ]);
      return sendJson(res, 200, { products, orders, customers, content });
    }

    // 5. Products endpoints
    if (pathname === '/api/products' && method === 'GET') {
      const products = await db.getProducts();
      return sendJson(res, 200, { products });
    }

    if (pathname === '/api/products' && method === 'POST') {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        return sendJson(res, 401, { error: 'Unauthorized: Admin login required.' });
      }
      const body = await parseJsonBody(req);
      if (!body.title || body.price === undefined) {
        return sendJson(res, 400, { error: 'Title and price are required.' });
      }
      const product = await db.createProduct(body);
      return sendJson(res, 201, { product });
    }

    const productMatch = pathname.match(/^\/api\/products\/([^/]+)$/);
    if (productMatch) {
      const productId = decodeURIComponent(productMatch[1]);
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        return sendJson(res, 401, { error: 'Unauthorized: Admin login required.' });
      }

      if (method === 'PUT' || method === 'PATCH') {
        const body = await parseJsonBody(req);
        const updated = await db.updateProduct(productId, body);
        if (!updated) {
          return sendJson(res, 404, { error: 'Product not found.' });
        }
        return sendJson(res, 200, { product: updated });
      }

      if (method === 'DELETE') {
        const deleted = await db.deleteProduct(productId);
        if (!deleted) {
          return sendJson(res, 404, { error: 'Product not found.' });
        }
        return sendJson(res, 200, { success: true });
      }
    }

    // 6. Orders endpoints
    if (pathname === '/api/orders/track' && method === 'GET') {
      const parsed = new URL(req.url || '/api/orders/track', 'http://localhost');
      const orderNumber = parsed.searchParams.get('orderNumber') || '';
      const phone = parsed.searchParams.get('phone') || '';
      if (!orderNumber.trim()) {
        return sendJson(res, 400, { error: 'Please provide your order number.' });
      }
      const order = await db.trackOrder(orderNumber, phone || undefined);
      if (!order) {
        return sendJson(res, 404, { error: 'No matching order found. Please check your order number and phone number.' });
      }
      return sendJson(res, 200, {
        order: {
          orderNumber: order.orderNumber,
          status: order.status,
          paymentStatus: order.paymentStatus,
          paymentMethod: order.paymentMethod,
          hasPaymentScreenshot: Boolean(order.paymentScreenshot),
          subtotal: order.subtotal,
          discount: order.discount,
          shipping: order.shipping,
          total: order.total,
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
          shippingAddress: {
            city: order.shippingAddress?.city,
            area: order.shippingAddress?.area,
          },
          items: order.items,
        },
      });
    }

    if (pathname === '/api/orders' && method === 'GET') {
      const orders = await db.getOrders();
      return sendJson(res, 200, { orders });
    }

    if (pathname === '/api/orders' && method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body.customer?.name || !body.customer?.phone || !Array.isArray(body.items) || body.items.length === 0) {
        return sendJson(res, 400, { error: 'Customer details and order items are required.' });
      }
      const allowedMethods = new Set(['cod', 'bank_transfer']);
      const paymentMethod = allowedMethods.has(body.paymentMethod) ? body.paymentMethod : 'cod';
      const paymentScreenshot =
        typeof body.paymentScreenshot === 'string' && body.paymentScreenshot.trim()
          ? body.paymentScreenshot.trim()
          : undefined;
      if (paymentMethod === 'bank_transfer' && !paymentScreenshot) {
        return sendJson(res, 400, {
          error: 'Please upload your bank transfer payment screenshot before placing the order.',
        });
      }
      const result = await db.createOrder({
        ...body,
        paymentMethod,
        paymentScreenshot,
      });
      return sendJson(res, 201, result);
    }

    if (pathname === '/api/orders/mark-seen' && method === 'POST') {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        return sendJson(res, 401, { error: 'Unauthorized: Admin login required.' });
      }
      const body = await parseJsonBody(req);
      const orderIds = Array.isArray(body?.orderIds) ? body.orderIds : undefined;
      const orders = await db.markOrdersSeen(orderIds);
      return sendJson(res, 200, { orders });
    }

    const orderMatch = pathname.match(/^\/api\/orders\/([^/]+)$/);
    if (orderMatch) {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        return sendJson(res, 401, { error: 'Unauthorized: Admin login required.' });
      }
      const orderId = decodeURIComponent(orderMatch[1]);

      if (method === 'PATCH' || method === 'PUT') {
        const body = await parseJsonBody(req);
        const validStatuses = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
        const validPaymentStatuses = ['unpaid', 'pending_verification', 'approved', 'paid', 'rejected', 'refunded'];
        const nextStatus = body.status && validStatuses.includes(body.status) ? body.status : undefined;
        const nextPaymentStatus =
          body.paymentStatus && validPaymentStatuses.includes(body.paymentStatus) ? body.paymentStatus : undefined;
        const seen = body.seen === true;
        if (!nextStatus && !nextPaymentStatus && !seen) {
          return sendJson(res, 400, { error: 'Please specify a valid status, paymentStatus, or seen flag.' });
        }
        const updated = await db.updateOrderStatus(orderId, nextStatus, nextPaymentStatus, seen);
        if (!updated) {
          return sendJson(res, 404, { error: 'Order not found.' });
        }
        return sendJson(res, 200, { order: updated });
      }

      if (method === 'DELETE') {
        const deleted = await db.deleteOrder(orderId);
        if (!deleted) {
          return sendJson(res, 404, { error: 'Order not found.' });
        }
        return sendJson(res, 200, { success: true });
      }
    }

    // 7. Customers endpoints
    if (pathname === '/api/customers' && method === 'GET') {
      const customers = await db.getCustomers();
      return sendJson(res, 200, { customers });
    }

    // 8. Site Content endpoints
    if (pathname === '/api/content' && method === 'GET') {
      const content = await db.getContent();
      return sendJson(res, 200, { content });
    }

    if (pathname === '/api/content' && (method === 'PUT' || method === 'POST')) {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        return sendJson(res, 401, { error: 'Unauthorized: Admin login required.' });
      }
      const body = await parseJsonBody(req);
      const content = await db.updateContent(body);
      return sendJson(res, 200, { content });
    }

    // 9. Contact Inquiries endpoints (Public POST, Admin GET/PATCH/DELETE)
    if (pathname === '/api/contact' && method === 'GET') {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        return sendJson(res, 401, { error: 'Unauthorized: Admin login required.' });
      }
      const inquiries = await db.getContactMessages();
      return sendJson(res, 200, { inquiries });
    }

    if (pathname === '/api/contact' && method === 'POST') {
      const body = await parseJsonBody(req);
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      const message = String(body.message || '').trim();
      if (!name || !email || !message) {
        return sendJson(res, 400, { error: 'Name, email, and message are required.' });
      }
      const saved = await db.createContactMessage({
        topic: String(body.topic || 'General Inquiry'),
        name,
        email,
        phone: body.phone ? String(body.phone) : undefined,
        orderNumber: body.orderNumber ? String(body.orderNumber) : undefined,
        message,
      });
      return sendJson(res, 201, { inquiry: saved, success: true });
    }

    const contactMatch = pathname.match(/^\/api\/contact\/([^/]+)$/);
    if (contactMatch) {
      const admin = getAuthenticatedAdmin(req);
      if (!admin) {
        return sendJson(res, 401, { error: 'Unauthorized: Admin login required.' });
      }
      const messageId = decodeURIComponent(contactMatch[1]);
      if (method === 'PATCH' || method === 'PUT') {
        const body = await parseJsonBody(req);
        const updated = await db.updateContactMessageStatus(messageId, String(body.status || 'resolved'));
        if (!updated) return sendJson(res, 404, { error: 'Inquiry not found.' });
        return sendJson(res, 200, { inquiry: updated });
      }
      if (method === 'DELETE') {
        const deleted = await db.deleteContactMessage(messageId);
        if (!deleted) return sendJson(res, 404, { error: 'Inquiry not found.' });
        return sendJson(res, 200, { success: true });
      }
    }

    return sendJson(res, 404, { error: `API route not found: ${method} ${pathname}` });
  } catch (err: any) {
    console.error('API Error:', err);
    return sendJson(res, 500, { error: err?.message || 'Internal Server Error' });
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleApiRequest(req, res);
}
