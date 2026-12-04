import { HashRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider } from '@/i18n';
import { DataProvider } from '@/context/DataContext';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { ToastProvider } from '@/context/ToastContext';
import { RequireAuth, RequirePermission, RequireStaff } from '@/components/routing/guards';
import ScrollToTop from '@/components/routing/ScrollToTop';

import StoreLayout from '@/layouts/StoreLayout';
import AccountLayout from '@/layouts/AccountLayout';
import AdminLayout, { AdminHomeRedirect as AdminHome } from '@/layouts/AdminLayout';
import AdminDashboard from '@/pages/admin/AdminDashboard';
import AdminProducts from '@/pages/admin/AdminProducts';
import { AdminCatalogSetup, AdminInventory, AdminSuppliers } from '@/pages/admin/AdminCatalogPages';
import { AdminCoupons, AdminOrders, AdminPayments, AdminReports } from '@/pages/admin/AdminSalesPages';
import { AdminCustomers, AdminDelivery, AdminReviews, AdminSettings, AdminStaff } from '@/pages/admin/AdminPeoplePages';

import HomePage from '@/pages/HomePage';
import ShopPage from '@/pages/ShopPage';
import { BestSellersPage, CategoriesPage, OffersPage, SeasonalPage } from '@/pages/CollectionPages';
import ProductPage from '@/pages/ProductPage';
import RecipesPage from '@/pages/RecipesPage';
import RecipePage from '@/pages/RecipePage';
import CartPage from '@/pages/CartPage';
import CheckoutPage from '@/pages/CheckoutPage';
import OrderConfirmationPage from '@/pages/OrderConfirmationPage';
import TrackOrderPage from '@/pages/TrackOrderPage';
import WishlistPage from '@/pages/WishlistPage';
import { AboutPage, ContactPage, FaqPage } from '@/pages/InfoPages';
import { LoginPage, RegisterPage } from '@/pages/AuthPages';
import NotFoundPage from '@/pages/NotFoundPage';


import { AccountOverview, ProfilePage, AddressesPage, OrdersPage, OrderDetailPage, ShoppingListsPage, LoyaltyPage, NotificationsPage } from '@/pages/account/AccountPages';


export default function App() {
  return (
    <HashRouter>
      <I18nProvider>
        <DataProvider>
          <AuthProvider>
            <WishlistProvider>
              <CartProvider>
                <ToastProvider>
                  <ScrollToTop />
                  <Routes>
                    <Route element={<StoreLayout />}>
                      <Route index element={<HomePage />} />
                      <Route path="shop" element={<ShopPage />} />
                      <Route path="categories" element={<CategoriesPage />} />
                      <Route path="category/:slug" element={<ShopPage />} />
                      <Route path="product/:slug" element={<ProductPage />} />
                      <Route path="seasonal" element={<SeasonalPage />} />
                      <Route path="best-sellers" element={<BestSellersPage />} />
                      <Route path="offers" element={<OffersPage />} />
                      <Route path="recipes" element={<RecipesPage />} />
                      <Route path="recipes/:slug" element={<RecipePage />} />
                      <Route path="cart" element={<CartPage />} />
                      <Route path="checkout" element={<CheckoutPage />} />
                      <Route path="order/:id" element={<OrderConfirmationPage />} />
                      <Route path="track" element={<TrackOrderPage />} />
                      <Route path="about" element={<AboutPage />} />
                      <Route path="contact" element={<ContactPage />} />
                      <Route path="faq" element={<FaqPage />} />
                      <Route path="wishlist" element={<WishlistPage />} />
                      <Route path="login" element={<LoginPage />} />
                      <Route path="register" element={<RegisterPage />} />
                      <Route
                        path="account"
                        element={
                          <RequireAuth>
                            <AccountLayout />
                          </RequireAuth>
                        }
                      >
                        <Route index element={<AccountOverview />} />
                        <Route path="profile" element={<ProfilePage />} />
                        <Route path="addresses" element={<AddressesPage />} />
                        <Route path="orders" element={<OrdersPage />} />
                        <Route path="orders/:id" element={<OrderDetailPage />} />
                        <Route path="lists" element={<ShoppingListsPage />} />
                        <Route path="loyalty" element={<LoyaltyPage />} />
                        <Route path="notifications" element={<NotificationsPage />} />
                      </Route>
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>

                    <Route
                      path="admin"
                      element={
                        <RequireStaff>
                          <AdminLayout />
                        </RequireStaff>
                      }
                    >
                      <Route index element={<AdminHome />} />
                      <Route path="dashboard" element={<RequirePermission permission="dashboard"><AdminDashboard /></RequirePermission>} />
                      <Route path="products" element={<RequirePermission permission="products"><AdminProducts /></RequirePermission>} />
                      <Route path="catalog" element={<RequirePermission permission="categories"><AdminCatalogSetup /></RequirePermission>} />
                      <Route path="inventory" element={<RequirePermission permission="inventory"><AdminInventory /></RequirePermission>} />
                      <Route path="suppliers" element={<RequirePermission permission="suppliers"><AdminSuppliers /></RequirePermission>} />
                      <Route path="orders" element={<RequirePermission permission="orders"><AdminOrders /></RequirePermission>} />
                      <Route path="customers" element={<RequirePermission permission="customers"><AdminCustomers /></RequirePermission>} />
                      <Route path="delivery" element={<RequirePermission permission="delivery"><AdminDelivery /></RequirePermission>} />
                      <Route path="payments" element={<RequirePermission permission="payments"><AdminPayments /></RequirePermission>} />
                      <Route path="coupons" element={<RequirePermission permission="coupons"><AdminCoupons /></RequirePermission>} />
                      <Route path="reviews" element={<RequirePermission permission="reviews"><AdminReviews /></RequirePermission>} />
                      <Route path="reports" element={<RequirePermission permission="reports"><AdminReports /></RequirePermission>} />
                      <Route path="staff" element={<RequirePermission permission="staff"><AdminStaff /></RequirePermission>} />
                      <Route path="settings" element={<RequirePermission permission="settings"><AdminSettings /></RequirePermission>} />
                      <Route path="*" element={<AdminHome />} />
                    </Route>
                  </Routes>
                </ToastProvider>
              </CartProvider>
            </WishlistProvider>
          </AuthProvider>
        </DataProvider>
      </I18nProvider>
    </HashRouter>
  );
}
