import { motion } from 'motion/react';
import { Search, Filter, UserCheck, UserX, Shield, AlertCircle, TrendingUp, Wallet } from 'lucide-react';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { useState } from 'react';

interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  balance: number;
  savings: number;
  healthScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  status: 'active' | 'suspended';
  joinedAt: string;
}

export function AdminUsers() {
  const [searchQuery, setSearchQuery] = useState('');

  const users: User[] = [
    {
      id: '1',
      name: 'Priya Sharma',
      email: 'priya@example.com',
      avatar: 'PS',
      balance: 45000,
      savings: 25000,
      healthScore: 87,
      riskLevel: 'low',
      status: 'active',
      joinedAt: '2024-01-15',
    },
    {
      id: '2',
      name: 'Rahul Kumar',
      email: 'rahul@example.com',
      avatar: 'RK',
      balance: 12000,
      savings: 8000,
      healthScore: 45,
      riskLevel: 'high',
      status: 'active',
      joinedAt: '2024-02-20',
    },
    {
      id: '3',
      name: 'Ananya Patel',
      email: 'ananya@example.com',
      avatar: 'AP',
      balance: 68000,
      savings: 42000,
      healthScore: 92,
      riskLevel: 'low',
      status: 'active',
      joinedAt: '2024-01-08',
    },
    {
      id: '4',
      name: 'Vikram Singh',
      email: 'vikram@example.com',
      avatar: 'VS',
      balance: 8500,
      savings: 3000,
      healthScore: 38,
      riskLevel: 'high',
      status: 'active',
      joinedAt: '2024-03-12',
    },
    {
      id: '5',
      name: 'Sneha Reddy',
      email: 'sneha@example.com',
      avatar: 'SR',
      balance: 32000,
      savings: 18000,
      healthScore: 68,
      riskLevel: 'medium',
      status: 'active',
      joinedAt: '2024-02-05',
    },
  ];

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'low':
        return 'from-green-500 to-emerald-500';
      case 'medium':
        return 'from-orange-500 to-amber-500';
      case 'high':
        return 'from-red-500 to-rose-500';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getRiskBadge = (level: string) => {
    switch (level) {
      case 'low':
        return { label: 'Low Risk', bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/50' };
      case 'medium':
        return { label: 'Medium Risk', bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/50' };
      case 'high':
        return { label: 'High Risk', bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/50' };
      default:
        return { label: 'Unknown', bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500/50' };
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
          User Management
        </h1>
        <p className="text-gray-400 text-lg">Monitor and manage platform users</p>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Users', value: '1,247', icon: UserCheck, gradient: 'from-blue-500 to-cyan-500' },
          { label: 'Active Today', value: '892', icon: TrendingUp, gradient: 'from-green-500 to-emerald-500' },
          { label: 'High Risk', value: '34', icon: AlertCircle, gradient: 'from-red-500 to-orange-500' },
          { label: 'Avg Balance', value: '₹32.5K', icon: Wallet, gradient: 'from-purple-500 to-pink-500' },
        ].map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 rounded-2xl bg-gradient-to-br from-gray-900/50 to-gray-800/30 border border-gray-700/50"
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <p className="text-gray-400 text-sm mb-1">{stat.label}</p>
              <p className="text-2xl font-bold text-white">{stat.value}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <Input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 h-12 bg-gray-900/50 border-gray-700/50 text-white placeholder:text-gray-500"
          />
        </div>
        <Button className="h-12 px-6 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50">
          <Filter className="w-5 h-5 mr-2" />
          Filters
        </Button>
      </div>

      {/* User Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredUsers.map((user, index) => {
          const riskBadge = getRiskBadge(user.riskLevel);
          return (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.02 }}
              className="p-6 rounded-3xl bg-gradient-to-br from-gray-900/50 to-gray-800/30 border border-gray-700/50 backdrop-blur-xl group"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${getRiskColor(user.riskLevel)} flex items-center justify-center text-white font-bold`}>
                    {user.avatar}
                  </div>
                  <div>
                    <h3 className="font-bold text-white">{user.name}</h3>
                    <p className="text-sm text-gray-400">{user.email}</p>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full ${riskBadge.bg} ${riskBadge.text} border ${riskBadge.border} text-xs font-semibold`}>
                  {riskBadge.label}
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="p-3 rounded-xl bg-gray-800/30">
                  <p className="text-xs text-gray-400 mb-1">Balance</p>
                  <p className="text-lg font-bold text-white">₹{user.balance.toLocaleString()}</p>
                </div>
                <div className="p-3 rounded-xl bg-gray-800/30">
                  <p className="text-xs text-gray-400 mb-1">Savings</p>
                  <p className="text-lg font-bold text-green-400">₹{user.savings.toLocaleString()}</p>
                </div>
              </div>

              {/* Health Score */}
              <div className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-400">Financial Health</span>
                  <span className="text-sm font-bold text-cyan-400">{user.healthScore}%</span>
                </div>
                <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${user.healthScore}%` }}
                    transition={{ duration: 1, delay: index * 0.05 + 0.2 }}
                    className={`h-full bg-gradient-to-r ${getRiskColor(user.riskLevel)}`}
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button className="flex-1 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-400">
                  <Shield className="w-4 h-4 mr-1" />
                  View
                </Button>
                <Button variant="outline" className="px-4 border-gray-700/50 text-gray-400 hover:bg-red-500/20 hover:border-red-500/50 hover:text-red-400">
                  <UserX className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
