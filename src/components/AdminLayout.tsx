import { useState, useEffect, useId, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { useStore, Order } from '../data/store';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  FileText,
  Settings,
  LogOut,
  Menu,
  ChevronRight,
  Bell,
  CheckCheck,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
} from 'lucide-react';

const sidebarItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/admin' },
  { icon: Package, label: 'Products', path: '/admin/products' },
  { icon: ShoppingCart, label: 'Orders', path: '/admin/orders' },
  { icon: Users, label: 'Customers', path: '/admin/customers' },
  { icon: FileText, label: 'Content', path: '/admin/content' },
  { icon: Settings, label: 'Settings', path: '/admin/settings' },
];

function playOrderChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.24);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore autoplay restrictions before user gesture
  }
}

export function AdminLayout() {
  const {
    isAdmin,
    authLoading,
    adminUser,
    logoutAdmin,
    unseenOrders,
    unseenOrderCount,
    newOrderAlerts,
    markOrderSeen,
    markAllOrdersSeen,
    dismissOrderAlert,
    orderSoundEnabled,
    setOrderSoundEnabled,
  } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [hasOpenModalDialog, setHasOpenModalDialog] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const notifContainerRef = useRef<HTMLDivElement>(null);
  const toastRegionRef = useRef<HTMLDivElement>(null);
  const lastFocusBeforeToastRef = useRef<HTMLElement | null>(null);
  const announcedAlertIdsRef = useRef<Set<string>>(new Set());
  const originalTitleRef = useRef<string>(typeof document !== 'undefined' ? document.title : 'Needle Collection');
  const notifPanelId = useId();

  // Keep browser tab title updated with unseen count while in Admin Portal
  useEffect(() => {
    if (!isAdmin) return;
    if (unseenOrderCount > 0) {
      document.title = `(${unseenOrderCount}) New Order${unseenOrderCount === 1 ? '' : 's'} — Needle Collection Admin`;
    } else {
      document.title = 'Admin Portal — Needle Collection';
    }
    return () => {
      document.title = originalTitleRef.current;
    };
  }, [isAdmin, unseenOrderCount]);

  // Suppress background toasts whenever a modal <dialog> is open
  useEffect(() => {
    const updateModalState = () => {
      setHasOpenModalDialog(Boolean(document.querySelector('dialog[open]')));
    };
    updateModalState();
    const observer = new MutationObserver(updateModalState);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open'],
    });
    return () => observer.disconnect();
  }, []);

  // Close notification dropdown on outside click or Escape
  useEffect(() => {
    if (!notifOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifOpen]);

  const visibleToasts = isAdmin && !hasOpenModalDialog ? newOrderAlerts : [];

  // Show/hide the manual popover toast container cleanly in the Top Layer
  useEffect(() => {
    const el = toastRegionRef.current as (HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    }) | null;
    if (!el) return;
    try {
      if (visibleToasts.length > 0) {
        if (typeof el.showPopover === 'function') {
          if (!el.matches(':popover-open')) {
            el.showPopover();
          }
        } else {
          el.classList.add(':popover-open');
        }
      } else {
        if (typeof el.hidePopover === 'function') {
          if (el.matches(':popover-open')) {
            el.hidePopover();
          }
        } else {
          el.classList.remove(':popover-open');
        }
      }
    } catch {
      // Ignore duplicate popover state transitions
    }
  }, [visibleToasts.length]);

  // Announce newly surfaced order toasts and play chime once per order ID
  useEffect(() => {
    if (visibleToasts.length === 0) return;
    const fresh = visibleToasts.filter(o => !announcedAlertIdsRef.current.has(o.id));
    if (fresh.length === 0) return;

    fresh.forEach(o => announcedAlertIdsRef.current.add(o.id));
    const latest = fresh[0];
    const message =
      fresh.length === 1
        ? `New order ${latest.orderNumber} from ${latest.customer.name} for Rs. ${latest.total.toLocaleString()}. Actions available`
        : `${fresh.length} new orders received, latest ${latest.orderNumber} from ${latest.customer.name}. Actions available`;

    if ('ariaNotify' in document && typeof (document as unknown as { ariaNotify?: (msg: string) => void }).ariaNotify === 'function') {
      (document as unknown as { ariaNotify: (msg: string) => void }).ariaNotify(message);
    } else {
      setLiveAnnouncement(message);
    }

    if (orderSoundEnabled) {
      playOrderChime();
    }
  }, [visibleToasts, orderSoundEnabled]);

  const handleOpenOrder = (order: Order) => {
    setNotifOpen(false);
    dismissOrderAlert(order.id);
    navigate(`/admin/orders?order=${encodeURIComponent(order.id)}`);
  };

  const handleDismissToast = (orderId: string) => {
    const remaining = visibleToasts.filter(o => o.id !== orderId);
    dismissOrderAlert(orderId);
    requestAnimationFrame(() => {
      const region = toastRegionRef.current;
      if (remaining.length > 0 && region) {
        const nextBtn = region.querySelector<HTMLButtonElement>('button[data-toast-dismiss]');
        nextBtn?.focus();
      } else if (lastFocusBeforeToastRef.current?.isConnected) {
        lastFocusBeforeToastRef.current.focus();
        lastFocusBeforeToastRef.current = null;
      }
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center">
        <div className="text-stone text-xs uppercase tracking-[0.2em]">Loading Admin Portal...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const initials = (adminUser?.name || 'Admin User')
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-ivory flex">
      {/* Screen-reader fallback live region for browsers without ariaNotify() */}
      <p className="visually-hidden">Order notifications</p>
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-ink text-ivory transform transition-transform duration-300 lg:translate-x-0 lg:static ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-white/10">
            <Link to="/admin" className="font-display text-xl tracking-[0.15em] uppercase">
              Needle Collection
            </Link>
            <p className="text-[10px] uppercase tracking-[0.2em] text-ivory/50 mt-1">Admin Panel</p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 py-6 px-3">
            {sidebarItems.map(item => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;
              const showBadge = item.path === '/admin/orders' && unseenOrderCount > 0;
              return (
                <Link
                  key={item.label}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 mb-1 text-sm transition-colors ${
                    isActive ? 'bg-oxblood text-ivory' : 'text-ivory/70 hover:text-ivory hover:bg-white/5'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon size={18} />
                  <span className="tracking-wide">{item.label}</span>
                  {showBadge && (
                    <span
                      aria-label={`${unseenOrderCount} unseen orders`}
                      className={`ml-auto px-2 py-0.5 text-[10px] font-medium tabular-nums rounded-full ${
                        isActive ? 'bg-ivory text-oxblood' : 'bg-brass text-ink'
                      }`}
                    >
                      {unseenOrderCount > 99 ? '99+' : unseenOrderCount}
                    </span>
                  )}
                  {isActive && <ChevronRight size={14} className={showBadge ? 'ml-1' : 'ml-auto'} />}
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-white/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-oxblood rounded-full flex items-center justify-center text-xs font-medium shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-sm truncate">{adminUser?.name || 'Admin User'}</p>
                <p className="text-[10px] text-ivory/50 truncate">{adminUser?.email || 'Owner'}</p>
              </div>
            </div>
            <button
              onClick={logoutAdmin}
              className="flex items-center gap-2 text-sm text-ivory/50 hover:text-ivory transition-colors"
            >
              <LogOut size={16} />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="h-16 bg-ivory border-b border-hairline flex items-center justify-between px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-ink" aria-label="Open menu">
              <Menu size={22} />
            </button>
            <div className="text-sm text-stone">
              {sidebarItems.find(i => i.path === location.pathname)?.label || 'Dashboard'}
            </div>
          </div>
          <div className="flex items-center gap-4">
            {/* Order Notification Bell */}
            <div ref={notifContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(prev => !prev)}
                aria-expanded={notifOpen}
                aria-controls={notifPanelId}
                aria-label={
                  unseenOrderCount > 0
                    ? `Order notifications, ${unseenOrderCount} unseen`
                    : 'Order notifications'
                }
                className="relative inline-flex items-center justify-center w-9 h-9 border border-hairline bg-ivory hover:border-oxblood hover:text-oxblood transition-colors"
              >
                <Bell size={16} aria-hidden="true" />
                {unseenOrderCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-oxblood text-ivory text-[10px] font-medium tabular-nums rounded-full flex items-center justify-center">
                    {unseenOrderCount > 99 ? '99+' : unseenOrderCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  id={notifPanelId}
                  className="absolute right-0 mt-2 w-80 sm:w-96 bg-ivory border border-hairline shadow-xl z-40"
                >
                  <div className="px-4 py-3 border-b border-hairline bg-parchment/50 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs uppercase tracking-[0.15em] font-medium text-ink">
                        Unseen Orders
                      </span>
                      {unseenOrderCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] bg-oxblood text-ivory tabular-nums">
                          {unseenOrderCount}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setOrderSoundEnabled(!orderSoundEnabled)}
                        aria-pressed={orderSoundEnabled}
                        title={orderSoundEnabled ? 'Mute new order sound' : 'Enable new order sound'}
                        aria-label={orderSoundEnabled ? 'Mute new order sound' : 'Enable new order sound'}
                        className="p-1.5 text-stone hover:text-ink hover:bg-parchment transition-colors"
                      >
                        {orderSoundEnabled ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
                      </button>
                      {unseenOrderCount > 0 && (
                        <button
                          type="button"
                          onClick={() => markAllOrdersSeen()}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] uppercase tracking-wider font-medium text-oxblood hover:bg-oxblood/10 transition-colors"
                        >
                          <CheckCheck size={12} aria-hidden="true" /> Mark all seen
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-hairline">
                    {unseenOrders.length === 0 ? (
                      <div className="p-6 text-center text-xs text-stone">
                        All orders have been reviewed.
                      </div>
                    ) : (
                      unseenOrders.slice(0, 8).map(order => (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => {
                            markOrderSeen(order.id);
                            handleOpenOrder(order);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-parchment/60 transition-colors flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-oxblood shrink-0" aria-hidden="true" />
                              <span className="text-sm font-medium text-ink truncate">
                                {order.orderNumber}
                              </span>
                              <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 bg-oxblood/10 text-oxblood font-medium">
                                New
                              </span>
                            </div>
                            <p className="text-xs text-stone mt-0.5 truncate">
                              {order.customer.name} · {order.items.length} item{order.items.length === 1 ? '' : 's'}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-medium text-ink tabular-nums">
                              Rs. {order.total.toLocaleString()}
                            </p>
                            <p className="text-[10px] text-stone mt-0.5">
                              {new Date(order.createdAt).toLocaleTimeString('en-PK', {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="px-4 py-2.5 border-t border-hairline bg-parchment/30 flex items-center justify-between">
                    <Link
                      to="/admin/orders"
                      onClick={() => setNotifOpen(false)}
                      className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.14em] font-medium text-oxblood hover:underline"
                    >
                      Open Orders Page <ArrowRight size={12} aria-hidden="true" />
                    </Link>
                    <span className="text-[10px] text-stone">Auto-syncing live</span>
                  </div>
                </div>
              )}
            </div>

            <Link to="/" className="text-[11px] uppercase tracking-[0.15em] text-stone hover:text-oxblood transition-colors">
              View Store →
            </Link>
            <Link to="/admin/settings" className="w-8 h-8 bg-parchment rounded-full flex items-center justify-center hover:bg-oxblood hover:text-ivory transition-colors" title={adminUser?.email}>
              <span className="text-xs font-medium">{initials[0] || 'A'}</span>
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Persistent New-Order Toast Notifications (popover="manual" in Top Layer) */}
      <div
        ref={toastRegionRef}
        role="region"
        aria-label="Notifications"
        {...({ popover: 'manual' } as any)}
        onFocusCapture={e => {
          const region = toastRegionRef.current;
          const prev = e.relatedTarget as HTMLElement | null;
          if (region && prev && !region.contains(prev)) {
            lastFocusBeforeToastRef.current = prev;
          }
        }}
        className="nc-toast-region"
      >
        {visibleToasts.map(order => (
          <div
            key={order.id}
            className="bg-ink text-ivory border border-brass/50 shadow-2xl p-4 flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.18em] text-brass font-medium">
                  New Order Received
                </p>
                <p className="text-sm font-medium mt-0.5 truncate">
                  {order.orderNumber} · {order.customer.name}
                </p>
                <p className="text-xs text-ivory/75 mt-0.5 tabular-nums">
                  Rs. {order.total.toLocaleString()} · {order.items.length} item{order.items.length === 1 ? '' : 's'}
                </p>
              </div>
              <button
                type="button"
                data-toast-dismiss=""
                onClick={() => handleDismissToast(order.id)}
                aria-label={`Dismiss notification for order ${order.orderNumber}`}
                className="p-1.5 text-ivory/60 hover:text-ivory hover:bg-white/10 transition-colors shrink-0"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  markOrderSeen(order.id);
                  handleOpenOrder(order);
                }}
                className="min-h-[36px] px-3.5 py-1.5 bg-oxblood text-ivory text-[11px] uppercase tracking-[0.14em] font-medium hover:bg-ivory hover:text-ink transition-colors inline-flex items-center gap-1.5"
              >
                View Order <ArrowRight size={12} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
