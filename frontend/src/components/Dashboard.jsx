import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, DollarSign, TrendingUp, Upload, Layers, ShoppingCart } from 'lucide-react';
import { api } from '../services/api';

export default function Dashboard({ refreshTrigger }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [refreshTrigger]);

  const loadStats = async () => {
    try {
      const data = await api.getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white/60">Loading dashboard...</div>
      </div>
    );
  }

  const categoryIcons = {
    comics: '📚',
    action_figure: '🦸',
    trading_card: '🃏',
    sports_card: '⚾',
    technology: '💻',
    video_game: '🎮',
    other: '📦',
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">Dashboard</h2>
        <p className="text-white/60">Manage your collectibles inventory</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <Package className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <p className="text-white/60 text-sm">Total Items</p>
              <p className="text-3xl font-bold text-white">{stats?.total_items || 0}</p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <p className="text-white/60 text-sm">Total Value</p>
              <p className="text-3xl font-bold text-white">
                ${(stats?.total_value || 0).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <Link to="/upload" className="card p-6 hover:bg-white/5 transition-all cursor-pointer">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
              <Upload className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <p className="text-white/60 text-sm">Quick Action</p>
              <p className="text-xl font-bold text-white">Upload Items</p>
            </div>
          </div>
        </Link>

        <Link to="/lots" className="card p-6 hover:bg-white/5 transition-all cursor-pointer">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-orange-500/20 rounded-xl flex items-center justify-center">
              <Layers className="w-6 h-6 text-orange-400" />
            </div>
            <div>
              <p className="text-white/60 text-sm">Quick Action</p>
              <p className="text-xl font-bold text-white">Build Lots</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Category Breakdown */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5" />
          Inventory by Category
        </h3>
        
        {stats?.by_category?.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.by_category.map((cat) => (
              <div
                key={cat.category}
                className="bg-white/5 rounded-lg p-4 border border-white/10"
              >
                <div className="text-3xl mb-2">
                  {categoryIcons[cat.category] || '📦'}
                </div>
                <p className="text-white font-medium capitalize">
                  {cat.category.replace('_', ' ')}
                </p>
                <p className="text-white/60 text-sm">{cat.count} items</p>
                <p className="text-green-400 font-semibold mt-1">
                  ${cat.total_value.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-white/40">
            <ShoppingCart className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No items in inventory yet</p>
            <Link to="/upload" className="btn-primary inline-block mt-4">
              Start Uploading
            </Link>
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Recent Activity</h3>
        <div className="text-white/40 text-center py-4">
          Upload some items to see recent activity here
        </div>
      </div>
    </div>
  );
}
