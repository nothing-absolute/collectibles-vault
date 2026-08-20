import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, SortAsc, SortDesc, DollarSign, Package, Edit2, Trash2 } from 'lucide-react';
import { api } from '../services/api';

const categories = [
  { value: '', label: 'All Categories' },
  { value: 'comics', label: 'Comics' },
  { value: 'action_figure', label: 'Action Figures' },
  { value: 'trading_card', label: 'Trading Cards' },
  { value: 'sports_card', label: 'Sports Cards' },
  { value: 'technology', label: 'Technology' },
  { value: 'video_game', label: 'Video Games' },
  { value: 'other', label: 'Other' },
];

const conditions = [
  { value: '', label: 'All Conditions' },
  { value: 'mint', label: 'Mint' },
  { value: 'near_mint', label: 'Near Mint' },
  { value: 'very_fine', label: 'Very Fine' },
  { value: 'fine', label: 'Fine' },
  { value: 'very_good', label: 'Very Good' },
  { value: 'good', label: 'Good' },
  { value: 'poor', label: 'Poor' },
];

const categoryColors = {
  comics: 'bg-blue-500',
  action_figure: 'bg-red-500',
  trading_card: 'bg-purple-500',
  sports_card: 'bg-green-500',
  technology: 'bg-cyan-500',
  video_game: 'bg-yellow-500',
  other: 'bg-gray-500',
};

export default function InventoryTable({ refreshTrigger }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: '',
    condition: '',
    is_for_sale: true,
    search: '',
  });
  const [sort, setSort] = useState({ by: 'created_at', order: 'desc' });

  useEffect(() => {
    loadItems();
  }, [refreshTrigger, filters, sort]);

  const loadItems = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.category) params.category = filters.category;
      if (filters.is_for_sale !== null) params.is_for_sale = filters.is_for_sale;
      params.sort_by = sort.by;
      params.sort_order = sort.order;
      params.limit = 200;
      
      const data = await api.getItems(params);
      setItems(data);
    } catch (err) {
      console.error('Failed to load items:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    await api.deleteItem(id);
    loadItems();
  };

  const filteredItems = items.filter(item => {
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      return (
        item.name?.toLowerCase().includes(searchLower) ||
        item.publisher?.toLowerCase().includes(searchLower) ||
        item.description?.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  const totalValue = filteredItems.reduce((sum, item) => sum + (item.estimated_value || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Inventory</h2>
          <p className="text-white/60">{filteredItems.length} items • ${totalValue.toFixed(2)} total value</p>
        </div>
        
        <Link to="/upload" className="btn-primary flex items-center gap-2">
          <Package className="w-4 h-4" />
          Add Items
        </Link>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="Search items..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="input-field pl-10"
            />
          </div>
          
          {/* Category Filter */}
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="input-field"
          >
            {categories.map(cat => (
              <option key={cat.value} value={cat.value}>{cat.label}</option>
            ))}
          </select>
          
          {/* For Sale Toggle */}
          <select
            value={filters.is_for_sale === null ? '' : filters.is_for_sale.toString()}
            onChange={(e) => setFilters({ 
              ...filters, 
              is_for_sale: e.target.value === '' ? null : e.target.value === 'true'
            })}
            className="input-field"
          >
            <option value="">All Status</option>
            <option value="true">For Sale</option>
            <option value="false">Not For Sale</option>
          </select>
          
          {/* Sort */}
          <div className="flex gap-2">
            <select
              value={sort.by}
              onChange={(e) => setSort({ ...sort, by: e.target.value })}
              className="input-field flex-1"
            >
              <option value="created_at">Date Added</option>
              <option value="name">Name</option>
              <option value="estimated_value">Value</option>
              <option value="category">Category</option>
            </select>
            <button
              onClick={() => setSort({ ...sort, order: sort.order === 'asc' ? 'desc' : 'asc' })}
              className="btn-secondary px-3"
            >
              {sort.order === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Items Table */}
      {loading ? (
        <div className="card p-8 text-center text-white/60">Loading inventory...</div>
      ) : filteredItems.length === 0 ? (
        <div className="card p-8 text-center text-white/40">
          <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No items found</p>
          <Link to="/upload" className="btn-primary inline-block mt-4">
            Upload Your First Item
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left p-4 text-white/60 font-medium">Item</th>
                  <th className="text-left p-4 text-white/60 font-medium">Category</th>
                  <th className="text-left p-4 text-white/60 font-medium">Condition</th>
                  <th className="text-left p-4 text-white/60 font-medium">Year</th>
                  <th className="text-right p-4 text-white/60 font-medium">Value</th>
                  <th className="text-right p-4 text-white/60 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr 
                    key={item.id}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {item.image_url && (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="w-12 h-12 object-cover rounded-lg"
                          />
                        )}
                        <div>
                          <Link 
                            to={`/item/${item.id}`}
                            className="text-white font-medium hover:text-blue-400 transition-colors"
                          >
                            {item.name}
                          </Link>
                          {item.publisher && (
                            <p className="text-white/60 text-sm">{item.publisher}</p>
                          )}
                          {item.issue_number && (
                            <p className="text-white/40 text-xs">#{item.issue_number}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs text-white ${categoryColors[item.category] || 'bg-gray-500'}`}>
                        {item.category?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-4 text-white/80 capitalize">
                      {item.condition?.replace('_', ' ')}
                    </td>
                    <td className="p-4 text-white/80">{item.year || '-'}</td>
                    <td className="p-4 text-right">
                      {item.estimated_value ? (
                        <span className="text-green-400 font-semibold">
                          ${item.estimated_value.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-white/40">-</span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/item/${item.id}`}
                          className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/60 hover:text-white"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-2 hover:bg-red-500/20 rounded-lg transition-colors text-white/60 hover:text-red-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
