import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Logo from '../components/ui/Logo';
import Sidebar from './Sidebar';
import { ROLE_PORTAL_CONFIG } from '../config/navigation.config';
import type { Role } from '../types';

interface MainLayoutProps {
  role: Role;
}

/** Authenticated portal shell with a responsive sidebar, mobile topbar, and route outlet. */
const MainLayout = ({ role }: MainLayoutProps) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const config = ROLE_PORTAL_CONFIG[role];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 font-sans">
      <Sidebar
        role={role}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Topbar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu size={20} />
            </button>
            <Logo size="normal" />
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {config.subtitle}
          </span>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-5 sm:p-8 max-w-[1280px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
