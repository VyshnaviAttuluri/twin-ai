import React from 'react';
import { AppLayout } from '../../components/Layout';
import { MOCK_USER } from '../../services/mockDb';
import { UserRole } from '../../types';
import { Users, Video, DollarSign, Activity } from 'lucide-react';

const AdminDashboard: React.FC = () => {
  // Override mock user role for this view context
  const adminUser = { ...MOCK_USER, role: UserRole.ADMIN };

  const stats = [
    { label: 'Total Users', value: '1,248', change: '+12%', icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Videos Generated', value: '8,430', change: '+24%', icon: Video, color: 'text-purple-600', bg: 'bg-purple-100' },
    { label: 'Revenue (Mo)', value: '$12,450', change: '+8%', icon: DollarSign, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Active Jobs', value: '14', change: '-2', icon: Activity, color: 'text-orange-600', bg: 'bg-orange-100' },
  ];

  return (
    <AppLayout user={adminUser}>
      <h2 className="text-2xl font-bold text-gray-900 mb-8">Platform Overview</h2>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className={`${stat.bg} ${stat.color} p-3 rounded-lg`}>
                <stat.icon size={24} />
              </div>
              <span className="text-sm font-semibold text-green-600 bg-green-50 px-2 py-1 rounded-full">{stat.change}</span>
            </div>
            <h3 className="text-3xl font-bold text-gray-900">{stat.value}</h3>
            <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-gray-900">Recent Signups</h3>
                <button className="text-sm text-maroon-900 font-medium">View All</button>
            </div>
            <div className="space-y-4">
                {[1,2,3,4,5].map(i => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                            <div>
                                <p className="font-medium text-gray-900">User #{1000+i}</p>
                                <p className="text-xs text-gray-500">user{i}@example.com</p>
                            </div>
                        </div>
                        <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-1 rounded">Free Plan</span>
                    </div>
                ))}
            </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-gray-900">Job Queue Monitor</h3>
                <div className="flex items-center gap-2 text-xs">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                    <span className="text-gray-500">System Healthy</span>
                </div>
            </div>
            <div className="space-y-4">
                 {[1,2,3].map(i => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                            <Activity size={16} className="text-gray-400" />
                            <div>
                                <p className="text-sm font-medium text-gray-900">Rendering Job #84{i}2</p>
                                <p className="text-xs text-gray-500">Veo-3.1 Model • 1080p</p>
                            </div>
                        </div>
                        <span className="text-xs text-yellow-600 font-medium">Processing...</span>
                    </div>
                ))}
            </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default AdminDashboard;
