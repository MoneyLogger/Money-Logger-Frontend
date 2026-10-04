import { Outlet, Link, useLocation } from 'react-router';
import { motion } from 'motion/react';
import {
  LayoutDashboard,
  Users,
  Receipt,
  Vault,
  StickyNote,
  Brain,
  BarChart3,
  Bell,
  Shield,
  Database,
  Download,
  FileText,
  Settings,
  Power,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';

export function AdminLayout() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const navItems = [
    { path: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true },
    { path: '/admin/users', icon: Users, label: 'Users' },
    { path: '/admin/transactions', icon: Receipt, label: 'Transactions' },
    { path: '/admin/savings', icon: Vault, label: 'Savings' },
    { path: '/admin/notes', icon: StickyNote, label: 'Notes' },
    { path: '/admin/predictions', icon: Brain, label: 'Predictions' },
    { path: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
    { path: '/admin/notifications', icon: Bell, label: 'Notifications' },
    { path: '/admin/security', icon: Shield, label: 'Security' },
    { path: '/admin/database', icon: Database, label: 'Database' },
    { path: '/admin/exports', icon: Download, label: 'Exports' },
    { path: '/admin/logs', icon: FileText, label: 'Logs' },
    { path: '/admin/settings', icon: Settings, label: 'Settings' },
  ];

  const isActive = (path: string, exact?: boolean) => {
    if (exact) return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white flex">
      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 280 : 80 }}
        className="bg-gradient-to-b from-gray-900/90 to-gray-800/50 border-r border-gray-700/50 backdrop-blur-xl fixed h-screen z-50 overflow-y-auto"
      >
        <div className="p-6">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/50">
              <Shield className="w-6 h-6 text-white" />
            </div>
            {sidebarOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <h1 className="font-bold text-lg bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                  Admin Panel
                </h1>
                <p className="text-xs text-gray-500">Super Admin</p>
              </motion.div>
            )}
          </div>

          {/* Toggle Button */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-full mb-6 p-3 rounded-xl bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 flex items-center justify-center transition-colors"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Navigation */}
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path, item.exact);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative flex items-center gap-3 px-4 py-3 rounded-xl transition-all group ${
                    active
                      ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/50'
                      : 'hover:bg-gray-800/50'
                  }`}
                >
                  {/* Active Glow */}
                  {active && (
                    <motion.div
                      layoutId="activeGlow"
                      className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 rounded-xl blur-xl"
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                  )}

                  <Icon
                    className={`w-5 h-5 relative z-10 ${
                      active ? 'text-cyan-400' : 'text-gray-400 group-hover:text-cyan-400'
                    }`}
                  />

                  {sidebarOpen && (
                    <span
                      className={`relative z-10 font-medium ${
                        active ? 'text-cyan-400' : 'text-gray-400 group-hover:text-white'
                      }`}
                    >
                      {item.label}
                    </span>
                  )}

                  {/* Hover Glow Effect */}
                  {!active && (
                    <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 to-blue-500/0 group-hover:from-cyan-500/5 group-hover:to-blue-500/5 rounded-xl transition-all" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Admin Profile */}
          <div className="mt-8 pt-6 border-t border-gray-700/50">
            <div className={`flex items-center gap-3 ${!sidebarOpen && 'justify-center'}`}>
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                  SA
                </div>
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-gray-900" />
              </div>
              {sidebarOpen && (
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">Super Admin</p>
                  <p className="text-xs text-gray-500">Online</p>
                </div>
              )}
            </div>

            {sidebarOpen && (
              <Link
                to="/"
                className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 transition-colors"
              >
                <Power className="w-4 h-4" />
                <span className="text-sm font-medium">Exit Admin</span>
              </Link>
            )}
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main
        className="flex-1 transition-all"
        style={{ marginLeft: sidebarOpen ? 280 : 80 }}
      >
        <Outlet />
      </main>
    </div>
  );
}
