import { useState, useEffect } from 'react';
import { Layers, Package, Plus, Minus, DollarSign, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../services/api';

export default function LotBuilder({ refreshTrigger }) {
  const [items, setItems] = useState([]);
  const [lots, setLots] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);
  const [lotName, setLotName] = useState('');

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const loadData = async () => {
    try {
      const [itemsData, lotsData] = await Promise.all([
        api.getItems({ in_lot: false, is_for_sale: true }),
        api.getLots({ is_for_sale: true }),
      ]);
      setItems(itemsData);
      setLots(lotsData);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleItem = (itemId) => {
    setSelectedItems(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const createLot = async () => {
    if (selectedItems.length === 0) return;
    
    try {
      await api.createLot({
        name: lotName || `Lot (${selectedItems.length} items)`,
        item_ids: selectedItems,
      });
      setSelectedItems([]);
      setLotName('');
      loadData();
    } catch (err) {
      console.error('Failed to create lot:', err);
    }
  };

  const optimizeAllLots = async () => {
    setOptimizing(true);
    try {
      await api.optimizeLots();
      loadData();
    } catch (err) {
      console.error('Failed to optimize lots:', err);
    } finally {
      setOptimizing(false);
    }
  };

  const selectedItemsData = items.filter(i => selectedItems.includes(i.id));
  const selectedTotal = selectedItemsData.reduce((sum, i) => sum + (i.estimated_value || 0), 0);
  
  // Calculate lot discount
  const getLotPrice = (total, count) => {
    let discount = 0.15;
    if (count >= 10) discount = 0.30;
    else if (count >= 5) discount = 0.20;
    if (total > 200) discount += 0.05;
    return total * (1 - discount);
  };

  const lotPrice = getLotPrice(selectedTotal, selectedItems.length);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white/60">Loading lots...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Lot Builder</h2>
          <p className="text-white/60">Group items into lots for better sales</p>
        </div>
        
        <button
          onClick={optimizeAllLots}
          disabled={optimizing || items.length === 0}
          className="btn-primary flex items-center gap-2"
        >
          <Sparkles className={`w-4 h-4 ${optimizing ? 'animate-spin' : ''}`} />
          Auto-Optimize Lots
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Available Items */}
        <div className="lg:col-span-2 card p-4">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Package className="w-5 h-5" />
            Available Items ({items.length})
          </h3>
          
          {items.length === 0 ? (
            <div className="text-center py-8 text-white/40">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No unassigned items available</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto">
              {items.map((item) => (
                <div
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    selectedItems.includes(item.id)
                      ? 'bg-blue-500/20 border-blue-500'
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {item.image_url && (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-12 h-12 object-cover rounded-lg"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">{item.name}</p>
                      <p className="text-white/60 text-sm">{item.publisher}</p>
                      {item.estimated_value && (
                        <p className="text-green-400 text-sm font-semibold">
                          ${item.estimated_value.toFixed(2)}
                        </p>
                      )}
                    </div>
                    <div className={`w-5 h-5 rounded border flex items-center justify-center ${
                      selectedItems.includes(item.id)
                        ? 'bg-blue-500 border-blue-500'
                        : 'border-white/30'
                    }`}>
                      {selectedItems.includes(item.id) && (
                        <span className="text-white text-xs">✓</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Lot Preview */}
        <div className="card p-4 h-fit sticky top-4">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Layers className="w-5 h-5" />
            Lot Preview
          </h3>
          
          {selectedItems.length === 0 ? (
            <div className="text-center py-8 text-white/40">
              <Layers className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Select items to create a lot</p>
            </div>
          ) : (
            <>
              {/* Lot Name */}
              <input
                type="text"
                placeholder="Lot name (optional)"
                value={lotName}
                onChange={(e) => setLotName(e.target.value)}
                className="input-field mb-4"
              />
              
              {/* Selected Items */}
              <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
                {selectedItemsData.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm">
                    <span className="text-white truncate">{item.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-white/60">${item.estimated_value?.toFixed(2) || '0'}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleItem(item.id);
                        }}
                        className="text-white/40 hover:text-red-400"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Pricing */}
              <div className="border-t border-white/10 pt-4 space-y-2">
                <div className="flex justify-between text-white/60">
                  <span>Individual Total</span>
                  <span>${selectedTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-white/60">
                  <span>Lot Discount</span>
                  <span>-{((1 - lotPrice / selectedTotal) * 100).toFixed(0)}%</span>
                </div>
                <div className="flex justify-between text-white font-bold text-lg">
                  <span>Lot Price</span>
                  <span className="text-green-400">${lotPrice.toFixed(2)}</span>
                </div>
              </div>
              
              {/* Create Button */}
              <button
                onClick={createLot}
                className="btn-primary w-full mt-4 flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Create Lot ({selectedItems.length} items)
              </button>
            </>
          )}
        </div>
      </div>

      {/* Existing Lots */}
      {lots.length > 0 && (
        <div className="card p-4">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Layers className="w-5 h-5" />
            Active Lots ({lots.length})
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lots.map((lot) => (
              <div
                key={lot.id}
                className="bg-white/5 rounded-lg p-4 border border-white/10"
              >
                <h4 className="text-white font-medium mb-2">{lot.name}</h4>
                <div className="space-y-1 text-sm">
                  <p className="text-white/60">{lot.items?.length || 0} items</p>
                  <p className="text-white/60">
                    Individual: ${lot.individual_total?.toFixed(2)}
                  </p>
                  <p className="text-green-400 font-semibold">
                    Lot Price: ${lot.lot_price?.toFixed(2)}
                  </p>
                  <p className="text-white/40">
                    {lot.discount_percent?.toFixed(0)}% discount
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
