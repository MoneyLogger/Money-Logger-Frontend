import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import { LayoutDashboard, TrendingUp, Target, BarChart3, Plus, Heart, StickyNote, Vault, Shield, FlaskConical, LogOut, Download, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { downloadExport, errorMessage } from '../lib/api';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { whatIf, setWhatIf } = useData();
  const [confirmWhatIfOff, setConfirmWhatIfOff] = useState(false);

  const changeWhatIf = async (enabled: boolean) => {
    try {
      await setWhatIf(enabled);
      toast.success(enabled ? 'What-If mode enabled. New transactions are simulated.' : 'What-If mode off. Simulations cleared.');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleExport = async (kind: 'excel' | 'csv') => {
    try {
      await downloadExport(kind);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/survival', icon: Heart, label: 'Survival' },
    { path: '/savings', icon: Vault, label: 'Savings' },
    { path: '/analytics', icon: BarChart3, label: 'Analytics' },
    { path: '/budget', icon: Target, label: 'Budget' },
    { path: '/notes', icon: StickyNote, label: 'Notes' },
  ];
  
  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };
  
  // Hide FAB on add transaction page
  const showFAB = location.pathname !== '/add';
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/70 border-b border-white/20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-xl bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Money Logger
                </h1>
                <p className="text-xs text-muted-foreground">Financial Survival Tracker</p>
              </div>
            </Link>
            
            <nav className="hidden md:flex items-center gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`relative px-4 py-2 rounded-xl transition-all ${
                      active
                        ? 'text-blue-600'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4" />
                      <span className="text-sm font-medium">{item.label}</span>
                    </div>
                    {active && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute inset-0 bg-gradient-to-r from-blue-100 to-purple-100 rounded-xl -z-10"
                        transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => (whatIf ? setConfirmWhatIfOff(true) : changeWhatIf(true))}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all ${
                  whatIf
                    ? 'bg-amber-100 border-amber-300 text-amber-800'
                    : 'bg-white/60 border-gray-200 text-gray-600 hover:text-gray-900'
                }`}
                title="What-If mode: try out spending without saving it"
              >
                <FlaskConical className="w-5 h-5" />
                <span className="hidden lg:inline text-sm font-medium">What-If {whatIf ? 'ON' : 'OFF'}</span>
              </button>
              <Link
                to="/admin"
                className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 hover:text-white rounded-xl border border-gray-700/50 transition-all"
                title="Admin Panel"
              >
                <Shield className="w-5 h-5" />
                <span className="hidden lg:inline">Admin</span>
              </Link>
              <Link
                to="/add"
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-lg transition-shadow"
              >
                <Plus className="w-5 h-5" />
                <span className="hidden sm:inline">Add Transaction</span>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white font-bold flex items-center justify-center shadow"
                    title={user?.username}
                  >
                    {user?.username?.[0]?.toUpperCase() ?? <User className="w-5 h-5" />}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="font-semibold">{user?.username}</p>
                    <p className="text-xs text-gray-500 font-normal truncate">{user?.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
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
      
      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
      
      {/* Floating Action Button (Mobile) */}
      <AnimatePresence>
        {showFAB && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="md:hidden fixed bottom-20 right-6 z-40"
          >
            <Link
              to="/add"
              className="flex items-center justify-center w-14 h-14 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full shadow-2xl hover:shadow-3xl transition-all active:scale-95"
            >
              <Plus className="w-7 h-7" />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Mobile Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-white/20 shadow-lg z-50">
        <div className="flex items-center justify-around py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${
                  active ? 'text-blue-600' : 'text-gray-600'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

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