import { motion } from 'motion/react';
import { Activity, User, Wallet, Target, AlertTriangle, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ActivityItem {
  id: string;
  type: 'transaction' | 'user' | 'savings' | 'alert' | 'budget';
  message: string;
  time: string;
  icon: any;
  color: string;
}

export function LiveActivityRadar() {
  const [activities, setActivities] = useState<ActivityItem[]>([
    {
      id: '1',
      type: 'transaction',
      message: 'Priya added ₹5,000 income',
      time: '2s ago',
      icon: Wallet,
      color: 'from-green-500 to-emerald-500',
    },
    {
      id: '2',
      type: 'user',
      message: 'New user registered: John Doe',
      time: '15s ago',
      icon: User,
      color: 'from-blue-500 to-cyan-500',
    },
    {
      id: '3',
      type: 'savings',
      message: 'Goal "Laptop Fund" completed',
      time: '1m ago',
      icon: Target,
      color: 'from-purple-500 to-pink-500',
    },
    {
      id: '4',
      type: 'alert',
      message: 'Suspicious transaction detected',
      time: '2m ago',
      icon: AlertTriangle,
      color: 'from-red-500 to-orange-500',
    },
    {
      id: '5',
      type: 'budget',
      message: 'Rahul exceeded food budget',
      time: '3m ago',
      icon: TrendingUp,
      color: 'from-orange-500 to-amber-500',
    },
  ]);

  // Simulate live updates
  useEffect(() => {
    const interval = setInterval(() => {
      const mockActivities: ActivityItem[] = [
        {
          id: Date.now().toString(),
          type: 'transaction',
          message: `User added ₹${Math.floor(Math.random() * 5000) + 500} expense`,
          time: 'Just now',
          icon: Wallet,
          color: 'from-green-500 to-emerald-500',
        },
        {
          id: Date.now().toString(),
          type: 'savings',
          message: 'New savings goal created',
          time: 'Just now',
          icon: Target,
          color: 'from-purple-500 to-pink-500',
        },
      ];

      const randomActivity = mockActivities[Math.floor(Math.random() * mockActivities.length)];
      setActivities((prev) => [randomActivity, ...prev.slice(0, 9)]);
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-6 rounded-3xl bg-gradient-to-br from-gray-900/50 to-gray-800/30 border border-gray-700/50 backdrop-blur-xl h-full">
      <div className="flex items-center gap-3 mb-6">
        <div className="relative">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [1, 0.5, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-0 rounded-xl bg-green-500/50 blur-lg"
          />
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">Live Activity</h3>
          <p className="text-xs text-gray-400">Real-time platform events</p>
        </div>
      </div>

      <div className="space-y-3 max-h-[600px] overflow-y-auto custom-scrollbar">
        {activities.map((activity, index) => {
          const Icon = activity.icon;
          return (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 rounded-2xl bg-gray-800/30 border border-gray-700/30 hover:border-gray-600/50 transition-all group"
            >
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${activity.color} flex items-center justify-center flex-shrink-0`}>
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-300 group-hover:text-white transition-colors">
                    {activity.message}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <style>
        {`
          .custom-scrollbar::-webkit-scrollbar {
            width: 6px;
          }
          .custom-scrollbar::-webkit-scrollbar-track {
            background: rgba(31, 41, 55, 0.3);
            border-radius: 10px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb {
            background: rgba(75, 85, 99, 0.5);
            border-radius: 10px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: rgba(107, 114, 128, 0.7);
          }
        `}
      </style>
    </div>
  );
}
