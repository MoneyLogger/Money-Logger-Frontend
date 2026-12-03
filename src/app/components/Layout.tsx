import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import { LayoutDashboard, Target, BarChart3, Plus, Heart, StickyNote, Vault, Shield, FlaskConical, LogOut, Download, User, MoreVertical, X, FileSpreadsheet, History, Compass, UserCog, ChevronRight } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { SyncStatus } from './SyncStatus';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { downloadExport, errorMessage } from '../lib/api';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from './ui/drawer';
import { DesktopNav } from './DesktopNav';
import { ProductTour, startTour } from './ProductTour';
import { EmailUpdatesToggle } from './EmailUpdatesToggle';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/survival', icon: Heart, label: 'Survival' },
  { path: '/savings', icon: Vault, label: 'Savings' },
  { path: '/analytics', icon: BarChart3, label: 'Analytics' },
  { path: '/budget', icon: Target, label: 'Budget' },
  { path: '/notes', icon: StickyNote, label: 'Notes' },
  { path: '/activity', icon: History, label: 'Activity' },
];

// Mobile bottom bar mirrors the Django template: four primary tabs + "More".
const mobileTabs = ['/', '/survival', '/analytics', '/budget'];
const moreItems = navItems.filter((i) => !mobileTabs.includes(i.path));

// Pages that render their own floating "+" button, so the global FAB stays hidden.
const pagesWithOwnFab = ['/add', '/notes', '/savings'];

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { whatIf, setWhatIf } = useData();
  const [confirmWhatIfOff, setConfirmWhatIfOff] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  // Close the "More" sheet whenever the route changes.
  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  const changeWhatIf = async (enabled: boolean) => {
    try {
      await setWhatIf(enabled);
      toast.success(enabled ? 'What-If mode enabled. New transactions are simulated.' : 'What-If mode off. Simulations cleared.');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const toggleWhatIf = () => (whatIf ? setConfirmWhatIfOff(true) : changeWhatIf(true));

  const handleExport = async (kind: 'excel' | 'csv') => {
    setMoreOpen(false);
    try {
      await downloadExport(kind);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleLogout = async () => {
    setMoreOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const moreActive = moreItems.some((i) => isActive(i.path));
  const showFAB = !pagesWithOwnFab.some((p) => location.pathname.startsWith(p));
  const initial = user?.username?.[0]?.toUpperCase();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/70 border-b border-white/20 shadow-sm pt-[env(safe-area-inset-top)]">
        <div className="w-full px-3 sm:px-6 lg:px-8 2xl:px-10">
          <div className="flex items-center gap-3 lg:gap-6 h-14 md:h-16">
            <Link to="/" className="flex items-center gap-2 sm:gap-3 group min-w-0 shrink-0">
              <BrandLogo className="w-9 h-9 md:w-11 md:h-11 drop-shadow-sm group-hover:scale-105 transition-transform" />
              <div className="min-w-0">
                <h1 className="font-bold text-lg md:text-xl leading-tight whitespace-nowrap bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Money Logger
                </h1>
                <p className="hidden sm:block md:hidden xl:block text-xs text-muted-foreground whitespace-nowrap">Financial Survival Tracker</p>
              </div>
            </Link>

            {/* Tablet & desktop: tabs that fit, the rest under "⋯" */}
            <div className="hidden md:flex flex-1 min-w-0">
              <DesktopNav items={navItems} isActive={isActive} />
            </div>
            <div className="flex-1 md:hidden" />

            <div className="flex items-center gap-2 shrink-0">
              <span data-tour="sync" className="inline-flex empty:hidden">
                <SyncStatus />
              </span>
              <button
                data-tour="whatif"
                onClick={toggleWhatIf}
                className={`flex items-center gap-1.5 px-2.5 md:px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
                  whatIf
                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 border-transparent text-white shadow'
                    : 'bg-white/60 border-gray-200 text-gray-600 hover:text-gray-900'
                }`}
                title="What-If mode: try out spending without saving it"
              >
                <FlaskConical className="w-4 h-4" />
                <span className="md:hidden xl:inline whitespace-nowrap max-[379px]:hidden">{whatIf ? 'Exit What-If' : 'What-If'}</span>
              </button>
              <button
                data-tour="tour"
                onClick={startTour}
                className="w-9 h-9 shrink-0 flex items-center justify-center rounded-xl border border-gray-200 bg-white/60 text-gray-600 hover:text-gray-900"
                title="Take the tour"
                aria-label="Take the tour"
              >
                <Compass className="w-4 h-4" />
              </button>
              <Link
                to="/add"
                data-tour="add"
                className="hidden md:flex items-center gap-2 px-3 lg:px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold rounded-xl shadow-sm hover:shadow-lg transition-shadow"
                title="Add Transaction"
              >
                <Plus className="w-5 h-5" />
                <span className="hidden lg:inline whitespace-nowrap">Add Transaction</span>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    data-tour="profile"
                    className="hidden md:flex w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white font-bold items-center justify-center shadow"
                    title={user?.username}
                  >
                    {initial ?? <User className="w-5 h-5" />}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 bg-white">
                  <DropdownMenuLabel>
                    <p className="font-semibold">{user?.username}</p>
                    <p className="text-xs text-gray-500 font-normal truncate">{user?.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/profile')}>
                    <UserCog className="w-4 h-4 mr-2" /> Profile &amp; password
                  </DropdownMenuItem>
                  {user?.is_admin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate('/admin')}>
                        <Shield className="w-4 h-4 mr-2" /> Admin panel
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="p-0">
                    <EmailUpdatesToggle className="px-2 py-1.5 text-sm" />
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={startTour}>
                    <Compass className="w-4 h-4 mr-2" /> Take the tour
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('excel')}>
                    <Download className="w-4 h-4 mr-2" /> Export to Excel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('csv')}>
                    <Download className="w-4 h-4 mr-2" /> Export as CSV (zip)
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="w-4 h-4 mr-2" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content — extra bottom padding on mobile so nothing hides behind the bottom bar */}
      {/* data-clarity-mask: session recordings never show amounts, notes or names */}
      <main data-clarity-mask="true" className="w-full px-3 sm:px-6 lg:px-8 2xl:px-10 pt-4 sm:pt-6 md:pt-8 pb-[calc(10rem+env(safe-area-inset-bottom))] md:pb-10">
        <Outlet />
      </main>

      {/* Floating Action Button (Mobile) */}
      <AnimatePresence>
        {showFAB && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="md:hidden fixed right-4 z-40 bottom-[calc(5.25rem+env(safe-area-inset-bottom))]"
          >
            <Link
              to="/add"
              data-tour="add-mobile"
              aria-label="Add Transaction"
              className="flex items-center justify-center w-14 h-14 bg-gradient-to-br from-blue-600 to-purple-600 text-white rounded-full shadow-xl shadow-purple-500/30 transition-transform active:scale-95"
            >
              <Plus className="w-7 h-7" />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/90 backdrop-blur-xl border-t border-gray-200/60 shadow-[0_-4px_6px_rgba(0,0,0,0.05)] pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 px-1 py-1.5">
          {navItems
            .filter((i) => mobileTabs.includes(i.path))
            .map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  data-tour={`nav-${item.path}`}
                  className={`relative flex flex-col items-center gap-1 py-1.5 rounded-xl transition-colors ${
                    active ? 'text-blue-600' : 'text-gray-500 active:text-gray-800'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activeMobileNav"
                      className="absolute top-0 h-1 w-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600"
                    />
                  )}
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] font-medium">{item.label}</span>
                </Link>
              );
            })}
          <button
            data-tour="more-mobile"
            onClick={() => setMoreOpen(true)}
            className={`relative flex flex-col items-center gap-1 py-1.5 rounded-xl transition-colors ${
              moreActive ? 'text-blue-600' : 'text-gray-500 active:text-gray-800'
            }`}
          >
            {moreActive && (
              <motion.span
                layoutId="activeMobileNav"
                className="absolute top-0 h-1 w-8 rounded-full bg-gradient-to-r from-blue-600 to-purple-600"
              />
            )}
            <MoreVertical className="w-5 h-5" />
            <span className="text-[11px] font-medium">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More Options" bottom sheet */}
      <Drawer open={moreOpen} onOpenChange={setMoreOpen}>
        <DrawerContent className="bg-white md:hidden">
          <div className="px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <DrawerTitle className="text-base font-bold text-gray-900">More options</DrawerTitle>
              <button
                onClick={() => setMoreOpen(false)}
                className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <DrawerDescription className="sr-only">Navigation, export and account options</DrawerDescription>

            <Link
              to="/profile"
              className="flex items-center gap-3 p-3 mb-1 rounded-xl bg-gradient-to-r from-blue-100/50 to-purple-100/50 active:opacity-80"
            >
              <div className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-base">
                {initial ?? <User className="w-5 h-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900 truncate">{user?.username}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                <p className="text-[11px] font-semibold text-purple-700 mt-0.5">Profile &amp; password</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
            </Link>

            <div className="h-px bg-gray-200 my-1.5" />

            {moreItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active ? 'bg-blue-500/10 text-blue-600' : 'text-gray-700 active:bg-blue-500/10'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {user?.is_admin && (
              <Link to="/admin" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 active:bg-blue-500/10">
                <Shield className="w-5 h-5" />
                <span>Admin panel</span>
              </Link>
            )}
            <button
              onClick={() => {
                setMoreOpen(false);
                startTour();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 active:bg-blue-500/10 text-left"
            >
              <Compass className="w-5 h-5" />
              <span>Take the tour</span>
            </button>
            <EmailUpdatesToggle className="px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 active:bg-blue-500/10 [&>svg]:w-5 [&>svg]:h-5" />
            <button
              onClick={() => handleExport('excel')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 active:bg-blue-500/10 text-left"
            >
              <FileSpreadsheet className="w-5 h-5" />
              <span>Export to Excel</span>
            </button>
            <button
              onClick={() => handleExport('csv')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 active:bg-blue-500/10 text-left"
            >
              <Download className="w-5 h-5" />
              <span>Export as CSV (zip)</span>
            </button>

            <div className="h-px bg-gray-200 my-1.5" />

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 active:bg-red-500/10 text-left"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </DrawerContent>
      </Drawer>

      <ProductTour />

      <AlertDialog open={confirmWhatIfOff} onOpenChange={setConfirmWhatIfOff}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Turn off What-If mode?</AlertDialogTitle>
            <AlertDialogDescription>
              All simulated transactions will be deleted. Confirm any you want to keep from the dashboard first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => changeWhatIf(false)} className="bg-amber-600 hover:bg-amber-700 text-white">
              Turn off and clear
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
