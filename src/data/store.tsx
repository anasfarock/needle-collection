import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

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
  paymentStatus: 'unpaid' | 'paid' | 'refunded';
  paymentMethod: 'cod' | 'jazzcash' | 'easypaisa' | 'card' | 'bank_transfer';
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
  createdAt: string;
  updatedAt: string;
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

export interface SiteContent {
  blocks: ContentBlock[];
  banners: BannerItem[];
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
};

const TOKEN_STORAGE_KEY = 'nc_admin_token';
const ADMIN_USER_KEY = 'nc_admin_user';
const LOCAL_CREDS_KEY = 'nc_admin_creds';
const PRODUCTS_CACHE_KEY = 'nc_products_cache_v3';
const ORDERS_CACHE_KEY = 'nc_orders_cache_v3';
const CUSTOMERS_CACHE_KEY = 'nc_customers_cache_v3';
const CONTENT_CACHE_KEY = 'nc_content_cache';
const CART_STORAGE_KEY = 'nc_cart';
const WISHLIST_STORAGE_KEY = 'nc_wishlist';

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
  updateOrderStatus: (orderId: string, status: Order['status'], paymentStatus?: Order['paymentStatus']) => Promise<void>;
  addProduct: (product: Omit<Product, 'id'> & { id?: string }) => Promise<Product>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  updateSiteContent: (updates: Partial<SiteContent>) => Promise<void>;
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
  const [siteContent, setSiteContent] = useState<SiteContent>(() => readJsonStorage(CONTENT_CACHE_KEY, initialSiteContent));
  const [dataLoading, setDataLoading] = useState<boolean>(true);

  const [cart, setCart] = useState<CartItem[]>(() => readJsonStorage(CART_STORAGE_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() => readJsonStorage(WISHLIST_STORAGE_KEY, []));

  const [isAdmin, setIsAdminState] = useState<boolean>(false);
  const [adminUser, setAdminUser] = useState<AdminProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  useEffect(() => {
    try { localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(products)); } catch {}
  }, [products]);

  useEffect(() => {
    try { localStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(orders)); } catch {}
  }, [orders]);

  useEffect(() => {
    try { localStorage.setItem(CUSTOMERS_CACHE_KEY, JSON.stringify(customers)); } catch {}
  }, [customers]);

  useEffect(() => {
    try { localStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify(siteContent)); } catch {}
  }, [siteContent]);

  useEffect(() => {
    try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart)); } catch {}
  }, [cart]);

  useEffect(() => {
    try { localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist)); } catch {}
  }, [wishlist]);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      const { isJson, data } = await safeParseJsonResponse(res);
      if (res.ok && isJson && data) {
        if (Array.isArray(data.products)) setProducts(data.products);
        if (Array.isArray(data.orders)) setOrders(data.orders);
        if (Array.isArray(data.customers)) setCustomers(data.customers);
        if (data.content) setSiteContent(data.content);
      }
    } catch (err) {
      console.warn('Could not fetch /api/bootstrap, using cached store state:', err);
    } finally {
      setDataLoading(false);
    }
  }, []);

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
  }, []);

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
        }),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (res.ok && isJson && data?.order) {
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
      console.warn('Order API fallback to local state:', err);
    }
    setOrders(prev => [order, ...prev]);
    return order;
  }, [refreshData]);

  const updateOrderStatus = useCallback(async (orderId: string, status: Order['status'], paymentStatus?: Order['paymentStatus']) => {
    setOrders(prev => prev.map(o => o.id === orderId ? {
      ...o,
      status,
      ...(paymentStatus ? { paymentStatus } : status === 'delivered' ? { paymentStatus: 'paid' } : {}),
      updatedAt: new Date().toISOString(),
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

  const updateSiteContent = useCallback(async (updates: Partial<SiteContent>) => {
    setSiteContent(prev => ({ ...prev, ...updates }));
    try {
      const res = await fetch('/api/content', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      const { isJson, data } = await safeParseJsonResponse(res);
      if (res.ok && isJson && data?.content) {
        setSiteContent(data.content);
      }
    } catch (err) {
      console.warn('Failed to update site content via API:', err);
    }
  }, []);

  const getStats = useCallback((): DashboardStats => {
    const today = new Date().toISOString().split('T')[0];
    const todayOrders = orders.filter(o => o.createdAt.startsWith(today));
    const todaySales = todayOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'confirmed').length;
    const totalRevenue = orders.filter(o => o.paymentStatus === 'paid').reduce((sum, o) => sum + o.total, 0);
    return {
      todaySales,
      todayOrders: todayOrders.length,
      pendingOrders,
      totalCustomers: customers.length,
      totalRevenue,
      conversionRate: 3.2,
    };
  }, [orders, customers]);

  return (
    <StoreContext.Provider value={{
      products, orders, customers, siteContent, cart, wishlist,
      isAdmin, authLoading, dataLoading, adminUser,
      setIsAdmin, loginAdmin, logoutAdmin, updateAdminProfile,
      addToCart, removeFromCart, updateCartQuantity, clearCart, toggleWishlist,
      addOrder, updateOrderStatus, addProduct, updateProduct, deleteProduct,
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
