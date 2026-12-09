import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { StoreProvider } from './data/store';
import { StorefrontLayout } from './components/StorefrontLayout';
import { AdminLayout } from './components/AdminLayout';
import { HomePage } from './pages/HomePage';
import { CollectionPage } from './pages/CollectionPage';
import { ProductPage } from './pages/ProductPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { SizeGuidePage } from './pages/SizeGuidePage';
import { ShippingReturnsPage } from './pages/ShippingReturnsPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { FaqsPage } from './pages/FaqsPage';
import { ContactUsPage } from './pages/ContactUsPage';
import { AdminDashboard } from './pages/admin/Dashboard';
import { AdminProducts } from './pages/admin/Products';
import { AdminOrders } from './pages/admin/Orders';
import { AdminCustomers } from './pages/admin/Customers';
import { AdminContent } from './pages/admin/Content';
import { AdminSettings } from './pages/admin/Settings';
import { AdminLogin } from './pages/admin/Login';

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          {/* Storefront */}
          <Route element={<StorefrontLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/collections/:category" element={<CollectionPage />} />
            <Route path="/product/:slug" element={<ProductPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/size-guide" element={<SizeGuidePage />} />
            <Route path="/shipping-returns" element={<ShippingReturnsPage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/faqs" element={<FaqsPage />} />
            <Route path="/contact-us" element={<ContactUsPage />} />
            <Route path="/contact" element={<ContactUsPage />} />
          </Route>
          
          {/* Admin */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/products" element={<AdminProducts />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/customers" element={<AdminCustomers />} />
            <Route path="/admin/content" element={<AdminContent />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
