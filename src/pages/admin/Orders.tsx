import { useState, useEffect, useId, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  useStore,
  Order,
  isOrderUnseen,
  formatPaymentMethod,
  getPaymentStatusMeta,
  getWhatsAppUrl,
} from '../../data/store';
import {
  Search,
  Eye,
  Trash2,
  AlertTriangle,
  X,
  Phone,
  MessageCircle,
  Printer,
  ChevronDown,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Image as ImageIcon,
  Building2,
  Check,
  CheckCheck,
  RefreshCw,
} from 'lucide-react';

const ORDER_STATUS_OPTIONS: { value: Order['status']; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'packed', label: 'Packed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function AdminOrders() {
  const {
    orders,
    unseenOrderCount,
    ordersSyncedAt,
    orderSyncing,
    updateOrderStatus,
    markOrderSeen,
    markAllOrdersSeen,
    refreshOrders,
    deleteOrder,
  } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPayment, setFilterPayment] = useState<string>('all');
  const [onlyUnseen, setOnlyUnseen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const deleteHeadingId = useId();
  const deleteDescId = useId();

  const openOrderDetails = (orderId: string) => {
    setSelectedOrderId(orderId);
    markOrderSeen(orderId);
  };

  useEffect(() => {
    const orderParam = searchParams.get('order');
    if (!orderParam) return;
    const match = orders.find(o => o.id === orderParam);
    if (match) {
      setSelectedOrderId(match.id);
      markOrderSeen(match.id);
      const next = new URLSearchParams(searchParams);
      next.delete('order');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, orders, markOrderSeen, setSearchParams]);

  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;
    if (orderToDelete && !dialog.open) {
      dialog.showModal();
    } else if (!orderToDelete && dialog.open) {
      dialog.close();
    }
  }, [orderToDelete]);

  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    };

    let pressedOutside = false;
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && !deleting) {
        dialog.close('cancel');
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [deleting]);

  const requestDeleteOrder = (order: Order) => {
    setDeleteError('');
    setOrderToDelete(order);
  };

  const closeDeleteConfirm = () => {
    if (deleting) return;
    const dialog = confirmDialogRef.current;
    if (dialog?.open) {
      dialog.close('cancel');
    } else {
      setOrderToDelete(null);
      setDeleteError('');
    }
  };

  const handleDialogCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    if (deleting) {
      e.preventDefault();
    }
  };

  const handleDialogClose = () => {
    const dialog = confirmDialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    setOrderToDelete(null);
    setDeleteError('');
  };

  const handleConfirmDelete = async () => {
    if (!orderToDelete || deleting) return;
    const targetId = orderToDelete.id;
    setDeleting(true);
    setDeleteError('');
    try {
      const result = await deleteOrder(targetId);
      if (!result.ok) {
        setDeleteError(result.error || 'Could not delete this order.');
        return;
      }
      if (selectedOrderId === targetId) {
        setSelectedOrderId(null);
      }
      const dialog = confirmDialogRef.current;
      if (dialog?.open) {
        dialog.close('delete');
      } else {
        setOrderToDelete(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  const selectedOrder = selectedOrderId
    ? orders.find(o => o.id === selectedOrderId) || null
    : null;

  const filtered = orders.filter(o => {
    if (
      search &&
      !o.orderNumber.toLowerCase().includes(search.toLowerCase()) &&
      !o.customer.name.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    if (onlyUnseen && !isOrderUnseen(o)) return false;
    if (filterStatus !== 'all' && o.status !== filterStatus) return false;
    if (filterPayment !== 'all' && o.paymentStatus !== filterPayment) return false;
    return true;
  });

  const statusColors: Record<string, string> = {
    pending: 'bg-brass/15 text-brass border-brass/30',
    confirmed: 'bg-sage/15 text-sage border-sage/30',
    packed: 'bg-oxblood/10 text-oxblood border-oxblood/25',
    shipped: 'bg-blue-50 text-blue-700 border-blue-200',
    delivered: 'bg-sage/15 text-sage border-sage/30',
    cancelled: 'bg-terracotta/15 text-terracotta border-terracotta/30',
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-1">
            <h1 className="font-display text-3xl">Orders</h1>
            {unseenOrderCount > 0 && (
              <span className="px-2.5 py-0.5 text-[11px] uppercase tracking-[0.14em] font-medium bg-oxblood text-ivory tabular-nums">
                {unseenOrderCount} unseen
              </span>
            )}
          </div>
          <p className="text-sm text-stone">
            {orders.length} total orders
            {ordersSyncedAt && (
              <span className="ml-2 text-xs text-stone/80">
                · Live synced {new Date(ordersSyncedAt).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' })}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {unseenOrderCount > 0 && (
            <button
              type="button"
              onClick={() => markAllOrdersSeen()}
              className="inline-flex items-center gap-2 bg-oxblood text-ivory px-4 py-2.5 text-[11px] uppercase tracking-[0.15em] font-medium hover:bg-ink transition-colors"
            >
              <CheckCheck size={14} aria-hidden="true" /> Mark All Seen
            </button>
          )}
          <button
            type="button"
            onClick={() => refreshOrders(true)}
            disabled={orderSyncing}
            className="inline-flex items-center gap-2 border border-hairline bg-ivory px-3.5 py-2.5 text-[11px] uppercase tracking-[0.15em] text-ink hover:border-oxblood hover:text-oxblood transition-colors disabled:opacity-60"
            title="Check for new orders now"
          >
            <RefreshCw size={13} className={orderSyncing ? 'animate-spin' : ''} aria-hidden="true" />
            {orderSyncing ? 'Syncing' : 'Refresh'}
          </button>
          <Link
            to="/admin/content?tab=payment"
            className="inline-flex items-center gap-2 border border-hairline bg-ivory px-4 py-2.5 text-[11px] uppercase tracking-[0.15em] text-ink hover:border-oxblood hover:text-oxblood transition-colors"
          >
            <Building2 size={14} /> Edit Bank Payment Details
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by order # or customer..."
            className="w-full pl-10 pr-4 py-2.5 border border-hairline text-sm outline-none focus:border-oxblood transition-colors"
          />
        </div>
        <button
          type="button"
          aria-pressed={onlyUnseen}
          onClick={() => setOnlyUnseen(prev => !prev)}
          className={`px-4 py-2.5 border text-xs uppercase tracking-[0.14em] font-medium transition-colors inline-flex items-center gap-2 ${
            onlyUnseen
              ? 'border-oxblood bg-oxblood text-ivory'
              : 'border-hairline bg-ivory text-ink hover:border-oxblood'
          }`}
        >
          <span>Unseen</span>
          <span
            className={`px-1.5 py-0.5 text-[10px] tabular-nums ${
              onlyUnseen ? 'bg-ivory text-oxblood' : 'bg-parchment text-stone'
            }`}
          >
            {unseenOrderCount}
          </span>
        </button>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="border border-hairline px-4 py-2.5 text-sm outline-none bg-transparent">
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="packed">Packed</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={filterPayment} onChange={e => setFilterPayment(e.target.value)} className="border border-hairline px-4 py-2.5 text-sm outline-none bg-transparent">
          <option value="all">All Payments</option>
          <option value="pending_verification">Pending Payment</option>
          <option value="approved">Payment Approved</option>
          <option value="paid">Paid</option>
          <option value="rejected">Payment Rejected</option>
          <option value="unpaid">Unpaid (COD)</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-ivory border border-hairline overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-hairline">
              <th className="text-left text-[10px] uppercase tracking-[0.15em] text-stone font-medium py-3 px-4">Order</th>
              <th className="text-left text-[10px] uppercase tracking-[0.15em] text-stone font-medium py-3 px-4">Customer</th>
              <th className="text-left text-[10px] uppercase tracking-[0.15em] text-stone font-medium py-3 px-4">Date</th>
              <th className="text-left text-[10px] uppercase tracking-[0.15em] text-stone font-medium py-3 px-4">Payment</th>
              <th className="text-left text-[10px] uppercase tracking-[0.15em] text-stone font-medium py-3 px-4">Total</th>
              <th className="text-left text-[10px] uppercase tracking-[0.15em] text-stone font-medium py-3 px-4">Status</th>
              <th className="text-right text-[10px] uppercase tracking-[0.15em] text-stone font-medium py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {filtered.map(order => {
              const unseen = isOrderUnseen(order);
              return (
              <tr
                key={order.id}
                className={`transition-colors ${
                  unseen ? 'bg-oxblood/[0.04] hover:bg-oxblood/[0.08]' : 'hover:bg-parchment/30'
                }`}
              >
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    {unseen && (
                      <span
                        className="w-2 h-2 rounded-full bg-oxblood shrink-0"
                        title="Unseen order"
                        aria-hidden="true"
                      />
                    )}
                    <p className="text-sm font-medium">{order.orderNumber}</p>
                    {unseen && (
                      <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 bg-oxblood text-ivory font-medium">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone">{order.items.length} items</p>
                </td>
                <td className="py-3 px-4">
                  <p className="text-sm">{order.customer.name}</p>
                  <p className="text-xs text-stone">{order.customer.city}</p>
                </td>
                <td className="py-3 px-4 text-sm text-stone">
                  {new Date(order.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                </td>
                <td className="py-3 px-4">
                  <p className="text-sm">{formatPaymentMethod(order.paymentMethod)}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    {(() => {
                      const meta = getPaymentStatusMeta(order.paymentStatus);
                      return (
                        <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                      );
                    })()}
                    {order.paymentScreenshot && (
                      <button
                        type="button"
                        onClick={() => openOrderDetails(order.id)}
                        className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-oxblood hover:underline"
                        title="View payment screenshot"
                      >
                        <ImageIcon size={11} /> Proof
                      </button>
                    )}
                  </div>
                </td>
                <td className="py-3 px-4 text-sm font-medium tabular-nums">Rs. {order.total.toLocaleString()}</td>
                <td className="py-3 px-4">
                  <div className="relative inline-block">
                    <select
                      aria-label={`Update status for order ${order.orderNumber}`}
                      value={order.status}
                      onChange={e => updateOrderStatus(order.id, e.target.value as Order['status'])}
                      className={`appearance-none border text-[10px] uppercase tracking-wider font-medium pl-2.5 pr-7 py-1.5 cursor-pointer outline-none focus:ring-1 focus:ring-oxblood transition-colors ${statusColors[order.status] || 'bg-parchment text-ink border-hairline'}`}
                    >
                      {ORDER_STATUS_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value} className="bg-ivory text-ink">
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={12}
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-75"
                    />
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-end gap-1.5">
                    {order.paymentStatus === 'pending_verification' && (
                      <button
                        type="button"
                        onClick={() => openOrderDetails(order.id)}
                        className="px-2.5 py-1.5 text-[10px] uppercase tracking-wider font-medium bg-brass/15 text-brass border border-brass/30 hover:bg-brass/25 transition-colors"
                      >
                        Verify Proof
                      </button>
                    )}
                    {unseen && (
                      <button
                        type="button"
                        onClick={() => markOrderSeen(order.id)}
                        className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] p-2 hover:bg-sage/15 text-oxblood hover:text-sage transition-colors"
                        title="Mark order as seen"
                        aria-label={`Mark order ${order.orderNumber} as seen`}
                      >
                        <Check size={15} aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openOrderDetails(order.id)}
                      className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] p-2 hover:bg-parchment transition-colors"
                      title="View order details"
                      aria-label={`View order ${order.orderNumber}`}
                    >
                      <Eye size={15} className="text-stone" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDeleteOrder(order)}
                      className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] p-2 hover:bg-terracotta/10 text-stone hover:text-terracotta transition-colors"
                      title="Delete order"
                      aria-label={`Delete order ${order.orderNumber}`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 px-4 text-center text-sm text-stone">
                  {onlyUnseen ? (
                    <div className="space-y-3">
                      <p>No unseen orders remaining.</p>
                      <button
                        type="button"
                        onClick={() => setOnlyUnseen(false)}
                        className="text-xs uppercase tracking-[0.15em] text-oxblood underline"
                      >
                        Show all orders
                      </button>
                    </div>
                  ) : (
                    'No orders found.'
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-ivory w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-6 border-b border-hairline flex flex-wrap items-center justify-between gap-4 sticky top-0 bg-ivory z-10">
              <div>
                <h2 className="text-lg font-medium">{selectedOrder.orderNumber}</h2>
                <p className="text-xs text-stone">{new Date(selectedOrder.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <select
                    aria-label="Order fulfillment status"
                    value={selectedOrder.status}
                    onChange={e => updateOrderStatus(selectedOrder.id, e.target.value as Order['status'])}
                    className={`appearance-none border text-[11px] uppercase tracking-wider font-medium pl-3 pr-8 py-2 cursor-pointer outline-none focus:ring-1 focus:ring-oxblood ${statusColors[selectedOrder.status] || 'bg-parchment text-ink border-hairline'}`}
                  >
                    {ORDER_STATUS_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value} className="bg-ivory text-ink">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={13}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 opacity-75"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(null)}
                  className="p-1.5 hover:bg-parchment transition-colors"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="p-6 space-y-6">
              {/* Customer */}
              <div>
                <h3 className="text-[10px] uppercase tracking-[0.15em] text-stone mb-2">Customer</h3>
                <p className="text-sm font-medium">{selectedOrder.customer.name}</p>
                <p className="text-sm text-stone flex items-center gap-1"><Phone size={12} /> {selectedOrder.customer.phone}</p>
                {selectedOrder.customer.email && <p className="text-sm text-stone">{selectedOrder.customer.email}</p>}
              </div>

              {/* Shipping Address */}
              <div>
                <h3 className="text-[10px] uppercase tracking-[0.15em] text-stone mb-2">Shipping Address</h3>
                <p className="text-sm">{selectedOrder.shippingAddress.address}</p>
                <p className="text-sm text-stone">{selectedOrder.shippingAddress.area}, {selectedOrder.shippingAddress.city}</p>
              </div>

              {/* Items */}
              <div>
                <h3 className="text-[10px] uppercase tracking-[0.15em] text-stone mb-2">Items</h3>
                <div className="space-y-3">
                  {selectedOrder.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-hairline">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-12 bg-parchment overflow-hidden">
                          <img src={item.product.images[0]} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <p className="text-sm">{item.product.title}</p>
                          <p className="text-xs text-stone">
                            {[item.color, item.size, `Qty ${item.quantity}`].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm tabular-nums">Rs. {(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="bg-parchment p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-stone">Subtotal</span>
                  <span className="tabular-nums">Rs. {selectedOrder.subtotal.toLocaleString()}</span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-stone">Discount</span>
                    <span className="text-terracotta tabular-nums">-Rs. {selectedOrder.discount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-stone">Shipping</span>
                  <span className="tabular-nums">{selectedOrder.shipping === 0 ? 'Free' : `Rs. ${selectedOrder.shipping.toLocaleString()}`}</span>
                </div>
                <div className="flex justify-between font-medium pt-2 border-t border-hairline">
                  <span>Total</span>
                  <span className="tabular-nums">Rs. {selectedOrder.total.toLocaleString()}</span>
                </div>
              </div>

              {/* Payment & Verification */}
              <div className="border border-hairline bg-parchment/40 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[10px] uppercase tracking-[0.15em] text-stone mb-1">
                      Payment Method & Verification
                    </h3>
                    <p className="text-sm font-medium text-ink">
                      {formatPaymentMethod(selectedOrder.paymentMethod)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {(() => {
                      const meta = getPaymentStatusMeta(selectedOrder.paymentStatus);
                      return (
                        <span className={`text-[10px] uppercase tracking-wider px-2.5 py-1 font-medium ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                      );
                    })()}
                  </div>
                </div>

                {selectedOrder.paymentScreenshot ? (
                  <div className="space-y-3 pt-2 border-t border-hairline">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-ink">Uploaded Payment Screenshot</p>
                      <a
                        href={selectedOrder.paymentScreenshot}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-oxblood hover:underline"
                      >
                        Open Full Image <ExternalLink size={11} />
                      </a>
                    </div>
                    <a
                      href={selectedOrder.paymentScreenshot}
                      target="_blank"
                      rel="noreferrer"
                      className="block max-w-sm border border-hairline bg-ivory overflow-hidden"
                    >
                      <img
                        src={selectedOrder.paymentScreenshot}
                        alt={`Payment receipt for ${selectedOrder.orderNumber}`}
                        className="w-full max-h-72 object-contain bg-ivory"
                      />
                    </a>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(selectedOrder.id, undefined, 'approved')}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium transition-colors ${
                          selectedOrder.paymentStatus === 'approved'
                            ? 'bg-sage text-ivory'
                            : 'bg-sage/90 text-ivory hover:bg-sage'
                        }`}
                      >
                        <CheckCircle2 size={14} />
                        {selectedOrder.paymentStatus === 'approved' ? 'Payment Approved' : 'Approve Payment'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(selectedOrder.id, undefined, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-oxblood/40 text-oxblood hover:bg-oxblood/10 transition-colors"
                      >
                        <XCircle size={14} />
                        {selectedOrder.paymentStatus === 'rejected' ? 'Rejected' : 'Reject Payment'}
                      </button>
                    </div>
                  </div>
                ) : selectedOrder.paymentMethod === 'bank_transfer' ? (
                  <p className="text-xs text-stone pt-2 border-t border-hairline">
                    No screenshot uploaded with this order.
                  </p>
                ) : null}

                {selectedOrder.paymentMethod !== 'bank_transfer' && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-hairline">
                    <span className="text-xs text-stone mr-1">Update payment:</span>
                    {(['unpaid', 'paid', 'refunded'] as const).map(ps => (
                      <button
                        key={ps}
                        type="button"
                        onClick={() => updateOrderStatus(selectedOrder.id, undefined, ps)}
                        className={`px-2.5 py-1 text-[10px] uppercase tracking-wider border transition-colors ${
                          selectedOrder.paymentStatus === ps
                            ? 'bg-oxblood text-ivory border-oxblood'
                            : 'bg-ivory border-hairline text-ink hover:border-oxblood'
                        }`}
                      >
                        {ps}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Status Timeline */}
              <div>
                <h3 className="text-[10px] uppercase tracking-[0.15em] text-stone mb-3">Order Timeline</h3>
                <div className="space-y-3">
                  {['pending', 'confirmed', 'packed', 'shipped', 'delivered'].map((s, i) => {
                    const statusOrder = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];
                    const currentIdx = statusOrder.indexOf(selectedOrder.status);
                    const isComplete = i <= currentIdx;
                    return (
                      <div key={s} className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${isComplete ? 'bg-sage' : 'bg-hairline'}`} />
                        <span className={`text-sm capitalize ${isComplete ? 'text-ink' : 'text-stone'}`}>{s}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-hairline flex flex-wrap gap-3">
              <a
                href={getWhatsAppUrl(
                  selectedOrder.customer.phone,
                  `Assalam o Alaikum ${selectedOrder.customer.name}, updating you regarding your Needle Collection order #${selectedOrder.orderNumber}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 text-sm border border-hairline hover:bg-parchment transition-colors flex items-center gap-2"
              >
                <MessageCircle size={14} /> WhatsApp Customer
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 text-sm border border-hairline hover:bg-parchment transition-colors flex items-center gap-2"
              >
                <Printer size={14} /> Print Invoice
              </button>
              <button
                type="button"
                onClick={() => requestDeleteOrder(selectedOrder)}
                className="sm:ml-auto px-5 py-2.5 text-sm border border-terracotta/40 text-terracotta hover:bg-terracotta/10 transition-colors flex items-center gap-2"
              >
                <Trash2 size={14} aria-hidden="true" /> Delete Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Order Confirmation Dialog */}
      <dialog
        ref={confirmDialogRef}
        aria-labelledby={deleteHeadingId}
        aria-describedby={deleteDescId}
        onCancel={handleDialogCancel}
        onClose={handleDialogClose}
        {...({ closedby: 'any' } as any)}
        className="nc-confirm-dialog bg-ivory text-ink border border-hairline w-full max-w-md shadow-xl"
      >
        <div className="p-6 border-b border-hairline flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-terracotta/10 text-terracotta flex items-center justify-center shrink-0">
              <AlertTriangle size={18} aria-hidden="true" />
            </div>
            <div>
              <h1 id={deleteHeadingId} className="font-display text-2xl text-ink leading-tight">
                Delete Order?
              </h1>
              {orderToDelete && (
                <p className="text-xs uppercase tracking-[0.14em] text-stone mt-1">
                  {orderToDelete.orderNumber}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={closeDeleteConfirm}
            disabled={deleting}
            aria-label="Close confirmation dialog"
            className="p-2 text-stone hover:text-ink hover:bg-parchment transition-colors disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p id={deleteDescId} className="text-sm text-stone leading-relaxed">
            {orderToDelete ? (
              <>
                Are you sure you want to permanently delete order{' '}
                <strong className="font-medium text-ink">{orderToDelete.orderNumber}</strong> for{' '}
                <strong className="font-medium text-ink">{orderToDelete.customer.name}</strong> (
                <span className="tabular-nums font-medium text-ink">
                  Rs. {orderToDelete.total.toLocaleString()}
                </span>
                )? This action cannot be undone.
              </>
            ) : (
              'Are you sure you want to permanently delete this order? This action cannot be undone.'
            )}
          </p>

          {deleteError && (
            <div role="alert" className="bg-terracotta/10 border border-terracotta/30 text-terracotta px-4 py-2.5 text-xs">
              {deleteError}
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-parchment/50 border-t border-hairline flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={closeDeleteConfirm}
            disabled={deleting}
            {...({ autofocus: '' } as any)}
            className="min-h-[44px] px-5 py-2.5 text-xs uppercase tracking-[0.15em] font-medium border border-hairline bg-ivory text-ink hover:border-ink transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={deleting}
            className="min-h-[44px] px-5 py-2.5 text-xs uppercase tracking-[0.15em] font-medium bg-terracotta text-ivory hover:bg-oxblood transition-colors inline-flex items-center gap-2 disabled:opacity-50"
          >
            <Trash2 size={14} aria-hidden="true" />
            {deleting ? 'Deleting...' : 'Delete Order'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
