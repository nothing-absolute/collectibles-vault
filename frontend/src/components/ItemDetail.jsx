import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Trash2, DollarSign, RefreshCw, ExternalLink, Tag, Calendar, Box } from 'lucide-react';
import { api } from '../services/api';

const categories = [
  { value: 'comics', label: 'Comics' },
  { value: 'action_figure', label: 'Action Figures' },
  { value: 'trading_card', label: 'Trading Cards' },
  { value: 'sports_card', label: 'Sports Cards' },
  { value: 'technology', label: 'Technology' },
  { value: 'video_game', label: 'Video Games' },
  { value: 'other', label: 'Other' },
];

const conditions = [
  { value: 'mint', label: 'Mint' },
  { value: 'near_mint', label: 'Near Mint' },
  { value: 'very_fine', label: 'Very Fine' },
  { value: 'fine', label: 'Fine' },
  { value: 'very_good', label: 'Very Good' },
  { value: 'good', label: 'Good' },
  { value: 'poor', label: 'Poor' },
];

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshingPrice, setRefreshingPrice] = useState(false);
  const [priceData, setPriceData] = useState(null);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    loadItem();
  }, [id]);

  const loadItem = async () => {
    try {
      const data = await api.getItem(id);
      setItem(data);
      setFormData(data);
    } catch (err) {
      console.error('Failed to load item:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateItem(id, formData);
      setItem(formData);
    } catch (err) {
      console.error('Failed to save:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    await api.deleteItem(id);
    navigate('/inventory');
  };

  const refreshPrice = async () => {
    setRefreshingPrice(true);
    try {
      const data = await api.getPriceEstimate(id);
      setPriceData(data);
      setFormData(prev => ({ ...prev, estimated_value: data.average_price }));
    } catch (err) {
      console.error('Failed to refresh price:', err);
    } finally {
      setRefreshingPrice(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white/60">Loading item...</div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="text-center py-12">
        <p className="text-white/60">Item not found</p>
        <button onClick={() => navigate('/inventory')} className="btn-primary mt-4">
          Back to Inventory
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/inventory')}
          className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/60 hover:text-white"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-white">Edit Item</h2>
        </div>
        <button
          onClick={handleDelete}
          className="btn-secondary flex items-center gap-2 text-red-400 hover:bg-red-500/20"
        >
          <Trash2 className="w-4 h-4" />
          Delete
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary flex items-center gap-2"
        >
          <Save className={`w-4 h-4 ${saving ? 'animate-spin' : ''}`} />
          Save Changes
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Image */}
          {item.image_url && (
            <div className="card p-4">
              <img
                src={item.image_url}
                alt={item.name}
                className="w-full max-h-96 object-contain rounded-lg"
              />
            </div>
          )}

          {/* Basic Info */}
          <div className="card p-4">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Tag className="w-5 h-5" />
              Item Details
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-white/60 text-sm mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-field"
                />
              </div>
              
              <div>
                <label className="block text-white/60 text-sm mb-1">Category</label>
                <select
                  value={formData.category || ''}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="input-field"
                >
                  {categories.map(cat => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-white/60 text-sm mb-1">Condition</label>
                <select
                  value={formData.condition || ''}
                  onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                  className="input-field"
                >
                  {conditions.map(cond => (
                    <option key={cond.value} value={cond.value}>{cond.label}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-white/60 text-sm mb-1">Year</label>
                <input
                  type="number"
                  value={formData.year || ''}
                  onChange={(e) => setFormData({ ...formData, year: e.target.value ? parseInt(e.target.value) : null })}
                  className="input-field"
                  placeholder="e.g., 1992"
                />
              </div>
              
              <div>
                <label className="block text-white/60 text-sm mb-1">Publisher / Brand</label>
                <input
                  type="text"
                  value={formData.publisher || ''}
                  onChange={(e) => setFormData({ ...formData, publisher: e.target.value })}
                  className="input-field"
                  placeholder="e.g., Marvel, Topps"
                />
              </div>
              
              <div>
                <label className="block text-white/60 text-sm mb-1">Issue / Card Number</label>
                <input
                  type="text"
                  value={formData.issue_number || ''}
                  onChange={(e) => setFormData({ ...formData, issue_number: e.target.value })}
                  className="input-field"
                  placeholder="e.g., 123"
                />
              </div>
            </div>
            
            <div className="mt-4">
              <label className="block text-white/60 text-sm mb-1">Description</label>
              <textarea
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input-field h-24 resize-none"
                placeholder="Notes about the item..."
              />
            </div>
          </div>

          {/* AI Analysis */}
          {item.ai_analysis && (
            <div className="card p-4">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Box className="w-5 h-5" />
                AI Analysis
              </h3>
              <pre className="bg-black/20 rounded-lg p-4 text-white/80 text-sm overflow-x-auto">
                {JSON.stringify(item.ai_analysis, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Pricing */}
          <div className="card p-4">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Pricing
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-white/60 text-sm mb-1">Estimated Value</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={formData.estimated_value || ''}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      estimated_value: e.target.value ? parseFloat(e.target.value) : null 
                    })}
                    className="input-field flex-1"
                  />
                  <button
                    onClick={refreshPrice}
                    disabled={refreshingPrice}
                    className="btn-secondary px-3"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshingPrice ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-white/60 text-sm mb-1">Asking Price</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.asking_price || ''}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    asking_price: e.target.value ? parseFloat(e.target.value) : null 
                  })}
                  className="input-field"
                />
              </div>
              
              <div>
                <label className="block text-white/60 text-sm mb-1">Last Sold Price</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.last_sold_price || ''}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    last_sold_price: e.target.value ? parseFloat(e.target.value) : null 
                  })}
                  className="input-field"
                />
              </div>
              
              {priceData && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 mt-4">
                  <p className="text-green-400 font-medium mb-2">Market Data</p>
                  <div className="text-sm space-y-1">
                    <p className="text-white/80">Average: ${priceData.average_price?.toFixed(2)}</p>
                    <p className="text-white/80">Range: ${priceData.min_price?.toFixed(2)} - ${priceData.max_price?.toFixed(2)}</p>
                    <p className="text-white/80">Sold: {priceData.sold_count} items</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Status */}
          <div className="card p-4">
            <h3 className="text-lg font-semibold text-white mb-4">Status</h3>
            
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_for_sale || false}
                  onChange={(e) => setFormData({ ...formData, is_for_sale: e.target.checked })}
                  className="w-4 h-4 rounded bg-white/10 border-white/20 text-blue-500 focus:ring-blue-500"
                />
                <span className="text-white">For Sale</span>
              </label>
              
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_sold || false}
                  onChange={(e) => setFormData({ ...formData, is_sold: e.target.checked })}
                  className="w-4 h-4 rounded bg-white/10 border-white/20 text-blue-500 focus:ring-blue-500"
                />
                <span className="text-white">Sold</span>
              </label>
              
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.in_lot || false}
                  onChange={(e) => setFormData({ ...formData, in_lot: e.target.checked })}
                  className="w-4 h-4 rounded bg-white/10 border-white/20 text-blue-500 focus:ring-blue-500"
                />
                <span className="text-white">In Lot</span>
              </label>
            </div>
          </div>

          {/* Metadata */}
          <div className="card p-4">
            <h3 className="text-sm font-semibold text-white/60 mb-3">Metadata</h3>
            <div className="text-sm space-y-2">
              <p className="text-white/60">
                <Calendar className="w-3 h-3 inline mr-1" />
                Added: {new Date(item.created_at).toLocaleDateString()}
              </p>
              <p className="text-white/60">
                <Calendar className="w-3 h-3 inline mr-1" />
                Updated: {new Date(item.updated_at).toLocaleDateString()}
              </p>
              {item.price_source && (
                <p className="text-white/60">
                  <DollarSign className="w-3 h-3 inline mr-1" />
                  Price Source: {item.price_source}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
