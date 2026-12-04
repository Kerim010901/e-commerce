import { Outlet } from 'react-router-dom';
import Header, { AnnouncementBar } from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import MiniCart from '@/components/layout/MiniCart';
import { MobileTabBar } from '@/components/layout/MobileNav';
import { useI18n } from '@/i18n';

export default function StoreLayout() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-screen flex-col pb-16 lg:pb-0">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-full focus:bg-forest focus:px-5 focus:py-3 focus:text-cream">
        {t('common.skipToContent')}
      </a>
      <AnnouncementBar />
      <Header />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <MiniCart />
      <MobileTabBar />
    </div>
  );
}
