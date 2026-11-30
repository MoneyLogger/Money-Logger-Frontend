import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { LayoutDashboard, Users, Trash2, ArrowLeft, Menu, Shield, LogOut, ChevronsLeft, ChevronsRight, ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '../ui/sheet';

const navItems = [
  { path: '/admin', icon: LayoutDashboard, label: 'Overview', exact: true },
  { path: '/admin/users', icon: Users, label: 'Users' },
  { path: '/admin/trash', icon: Trash2, label: 'Trash' },
];

function useCollapsed() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('admin-sidebar-collapsed') === '1';
    } catch {
      return false;
    }
  });
  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem('admin-sidebar-collapsed', c ? '0' : '1');
      } catch {
        /* storage unavailable */
      }
      return !c;
    });
  return [collapsed, toggle] as const;
}

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [collapsed, toggleCollapsed] = useCollapsed();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const isActive = (path: string, exact?: boolean) =>
    exact ? location.pathname === path : location.pathname.startsWith(path);

  const current = navItems.find((i) => isActive(i.path, i.exact)) ?? navItems[0];
  const initial = user?.username?.[0]?.toUpperCase() ?? 'A';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  /** Sidebar body, shared by the desktop rail and the mobile sheet. `compact` = icons only. */
  const SidebarBody = ({ compact }: { compact: boolean }) => (
    <div className="flex h-full flex-col">
      <div className={`flex items-center gap-3 h-16 shrink-0 ${compact ? 'justify-center px-2' : 'px-5'}`}>
        <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
          <Shield className="w-5 h-5 text-white" />
        </div>
        {!compact && (
          <div className="min-w-0">
            <p className="font-bold leading-tight bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent whitespace-nowrap">
              Money Logger
            </p>
            <p className="text-xs text-gray-500">Admin console</p>
          </div>
        )}
      </div>

      <nav className={`flex-1 overflow-y-auto py-4 space-y-1 ${compact ? 'px-2' : 'px-3'}`}>
        {!compact && <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Manage</p>}
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path, item.exact);
          return (
            <Link
              key={item.path}
              to={item.path}
              title={compact ? item.label : undefined}
              className={`relative flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium transition-colors ${
                compact ? 'justify-center px-2' : 'px-3'
              } ${active ? 'text-purple-700' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}
            >
              {active && (
                <motion.span
                  layoutId={compact ? 'adminNavCompact' : 'adminNav'}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-100 to-purple-100"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <Icon className="relative w-5 h-5 shrink-0" />
              {!compact && <span className="relative">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className={`shrink-0 border-t border-gray-200/70 p-3 space-y-1`}>
        <Link
          to="/"
          title={compact ? 'Back to app' : undefined}
          className={`flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 ${compact ? 'justify-center px-2' : 'px-3'}`}
        >
          <ArrowLeft className="w-5 h-5 shrink-0" />
          {!compact && <span>Back to app</span>}
        </Link>
        <div className={`flex items-center gap-3 rounded-xl py-2 ${compact ? 'justify-center px-0' : 'px-3'}`}>
          <div className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white font-bold flex items-center justify-center text-sm">
            {initial}
          </div>
          {!compact && (
            <>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900 truncate">{user?.username ?? 'Admin'}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
              <button onClick={handleLogout} className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50" title="Log out">
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/60 to-purple-50/60">
      {/* Tablet & desktop sidebar */}
      <aside
        className={`hidden md:block fixed inset-y-0 left-0 z-40 bg-white/85 backdrop-blur-xl border-r border-gray-200/70 transition-[width] duration-200 ${
          collapsed ? 'w-20' : 'w-20 lg:w-64'
        }`}
      >
        {/* Tablet: always icons. Desktop: follows the collapse toggle. */}
        <div className="h-full lg:hidden">
          <SidebarBody compact />
        </div>
        <div className="hidden h-full lg:block">
          <SidebarBody compact={collapsed} />
        </div>
        <button
          onClick={toggleCollapsed}
          className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 items-center justify-center rounded-full bg-white border border-gray-200 shadow text-gray-500 hover:text-purple-600"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronsRight className="w-3.5 h-3.5" /> : <ChevronsLeft className="w-3.5 h-3.5" />}
        </button>
      </aside>

      {/* Phone: slide-out menu */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0 bg-white">
          <SheetTitle className="sr-only">Admin navigation</SheetTitle>
          <SheetDescription className="sr-only">Admin sections</SheetDescription>
          <SidebarBody compact={false} />
        </SheetContent>
      </Sheet>

      <div className={`transition-[padding] duration-200 md:pl-20 ${collapsed ? '' : 'lg:pl-64'}`}>
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/75 backdrop-blur-xl border-b border-gray-200/70 pt-[env(safe-area-inset-top)] box-content">
          <div className="h-full px-3 sm:px-6 lg:px-8 flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 -ml-1 rounded-lg text-gray-600 hover:bg-gray-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            {/* Phone: brand. Tablet/desktop: breadcrumb (the page itself carries the big title). */}
            <div className="md:hidden flex items-center gap-2 min-w-0 flex-1">
              <div className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <p className="font-bold text-gray-900 truncate">Admin</p>
            </div>
            <nav className="hidden md:flex items-center gap-2 text-sm min-w-0 flex-1" aria-label="Breadcrumb">
              <Link to="/admin" className="text-gray-500 hover:text-gray-800">Admin</Link>
              <ChevronRight className="w-4 h-4 text-gray-300" />
              <span className="font-medium text-gray-900 truncate">{current.label}</span>
            </nav>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:border-purple-300 hover:text-purple-700"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back to app</span>
            </Link>
          </div>
        </header>

        <main className="px-3 sm:px-6 lg:px-8 py-5 sm:py-8 pb-[calc(2rem+env(safe-area-inset-bottom))] max-w-[1400px]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
