import React, { useState } from 'react';
import { Plus, Trash2, Receipt, X, Calculator } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generateId, formatCurrency, formatDate } from '../utils/calculations';
import { Bill, BillItem } from '../types';

export default function BillManager() {
  const { state, dispatch } = useApp();
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    storeName: '',
    date: new Date().toISOString().split('T')[0],
    paidBy: '',
  });
  const [items, setItems] = useState<Omit<BillItem, 'id'>[]>([]);

  const addNewItem = () => {
    const newItem: Omit<BillItem, 'id'> = {
      name: '',
      cost: 0,
      quantity: 1,
      category: 'General',
      splitType: 'evenly',
      splitData: {},
      sharedBy: state.flatmates.map(f => f.id),
    };
    
    // Initialize split data for evenly split
    state.flatmates.forEach(flatmate => {
      newItem.splitData[flatmate.id] = {};
    });
    
    setItems([...items, newItem]);
  };

  const updateItem = (index: number, field: keyof Omit<BillItem, 'id'>, value: any) => {
    const updatedItems = [...items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    
    // Reset split data when split type changes
    if (field === 'splitType') {
      const newSplitData: { [key: string]: any } = {};
      updatedItems[index].sharedBy.forEach(flatmateId => {
        newSplitData[flatmateId] = {};
      });
      updatedItems[index].splitData = newSplitData;
    }
    
    setItems(updatedItems);
  };

  const updateSplitData = (itemIndex: number, flatmateId: string, field: 'amount' | 'shares' | 'percentage', value: number) => {
    const updatedItems = [...items];
    if (!updatedItems[itemIndex].splitData[flatmateId]) {
      updatedItems[itemIndex].splitData[flatmateId] = {};
    }
    updatedItems[itemIndex].splitData[flatmateId][field] = value;
    setItems(updatedItems);
  };

  const toggleFlatmateInSplit = (itemIndex: number, flatmateId: string) => {
    const updatedItems = [...items];
    const item = updatedItems[itemIndex];
    
    if (item.sharedBy.includes(flatmateId)) {
      item.sharedBy = item.sharedBy.filter(id => id !== flatmateId);
      delete item.splitData[flatmateId];
    } else {
      item.sharedBy.push(flatmateId);
      item.splitData[flatmateId] = {};
    }
    
    setItems(updatedItems);
  };

  const calculateSplitAmounts = (item: Omit<BillItem, 'id'>) => {
    const amounts: { [key: string]: number } = {};
    
    switch (item.splitType) {
      case 'evenly':
        const evenAmount = item.cost / item.sharedBy.length;
        item.sharedBy.forEach(id => {
          amounts[id] = evenAmount;
        });
        break;
        
      case 'amounts':
        item.sharedBy.forEach(id => {
          amounts[id] = item.splitData[id]?.amount || 0;
        });
        break;
        
      case 'shares':
        const totalShares = item.sharedBy.reduce((sum, id) => 
          sum + (item.splitData[id]?.shares || 1), 0);
        item.sharedBy.forEach(id => {
          const shares = item.splitData[id]?.shares || 1;
          amounts[id] = (shares / totalShares) * item.cost;
        });
        break;
        
      case 'percentages':
        item.sharedBy.forEach(id => {
          const percentage = item.splitData[id]?.percentage || 0;
          amounts[id] = (percentage / 100) * item.cost;
        });
        break;
    }
    
    return amounts;
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.storeName.trim() || !formData.paidBy || items.length === 0) return;

    const totalAmount = items.reduce((sum, item) => sum + item.cost, 0);
    
    const newBill: Bill = {
      id: generateId(),
      storeName: formData.storeName.trim(),
      date: formData.date,
      paidBy: formData.paidBy,
      items: items.map(item => ({
        ...item,
        id: generateId(),
      })),
      totalAmount,
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_BILL', payload: newBill });
    
    // Reset form
    setFormData({
      storeName: '',
      date: new Date().toISOString().split('T')[0],
      paidBy: '',
    });
    setItems([]);
    setShowAddForm(false);
  };

  const handleRemoveBill = (id: string) => {
    if (confirm('Are you sure you want to delete this bill?')) {
      dispatch({ type: 'REMOVE_BILL', payload: id });
    }
  };

  const renderSplitControls = (item: Omit<BillItem, 'id'>, itemIndex: number) => {
    const splitAmounts = calculateSplitAmounts(item);
    const totalAssigned = Object.values(splitAmounts).reduce((sum, amount) => sum + amount, 0);
    const isValid = Math.abs(totalAssigned - item.cost) < 0.01;

    return (
      <div className="mt-4 p-4 bg-white rounded-lg border border-gray-300">
        <div className="flex items-center justify-between mb-3">
          <h5 className="font-medium text-gray-900">Split Configuration</h5>
          <div className="flex items-center space-x-2">
            <Calculator className="h-4 w-4 text-gray-500" />
            <span className={`text-sm font-medium ${isValid ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(totalAssigned)} / {formatCurrency(item.cost)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">
              Split Method
            </label>
            <select
              value={item.splitType}
              onChange={(e) => updateItem(itemIndex, 'splitType', e.target.value)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border px-3 py-2 text-sm"
            >
              <option value="evenly">Split Evenly</option>
              <option value="amounts">Split by Amounts</option>
              <option value="shares">Split by Shares</option>
              <option value="percentages">Split by Percentages</option>
            </select>
          </div>
          
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">
              People Involved ({item.sharedBy.length})
            </label>
            <div className="flex flex-wrap gap-1">
              {state.flatmates.map(flatmate => (
                <button
                  key={flatmate.id}
                  type="button"
                  onClick={() => toggleFlatmateInSplit(itemIndex, flatmate.id)}
                  className={`px-2 py-1 text-xs rounded-full border transition-colors ${
                    item.sharedBy.includes(flatmate.id)
                      ? 'bg-blue-100 text-blue-800 border-blue-300'
                      : 'bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200'
                  }`}
                >
                  {flatmate.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {item.sharedBy.length > 0 && (
          <div className="space-y-2">
            <h6 className="text-sm font-medium text-gray-700">Individual Contributions</h6>
            {item.sharedBy.map(flatmateId => {
              const flatmate = state.flatmates.find(f => f.id === flatmateId);
              if (!flatmate) return null;

              return (
                <div key={flatmateId} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium text-gray-900">{flatmate.name}</span>
                  
                  <div className="flex items-center space-x-2">
                    {item.splitType === 'amounts' && (
                      <div className="flex items-center space-x-1">
                        <span className="text-xs text-gray-500">₹</span>
                        <input
                          type="number"
                          value={item.splitData[flatmateId]?.amount || ''}
                          onChange={(e) => updateSplitData(itemIndex, flatmateId, 'amount', parseFloat(e.target.value) || 0)}
                          className="w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:border-blue-500 focus:ring-blue-500"
                          placeholder="0"
                          min="0"
                          step="0.01"
                        />
                      </div>
                    )}
                    
                    {item.splitType === 'shares' && (
                      <div className="flex items-center space-x-1">
                        <input
                          type="number"
                          value={item.splitData[flatmateId]?.shares || 1}
                          onChange={(e) => updateSplitData(itemIndex, flatmateId, 'shares', parseInt(e.target.value) || 1)}
                          className="w-16 px-2 py-1 text-sm border border-gray-300 rounded focus:border-blue-500 focus:ring-blue-500"
                          min="1"
                        />
                        <span className="text-xs text-gray-500">shares</span>
                      </div>
                    )}
                    
                    {item.splitType === 'percentages' && (
                      <div className="flex items-center space-x-1">
                        <input
                          type="number"
                          value={item.splitData[flatmateId]?.percentage || ''}
                          onChange={(e) => updateSplitData(itemIndex, flatmateId, 'percentage', parseFloat(e.target.value) || 0)}
                          className="w-16 px-2 py-1 text-sm border border-gray-300 rounded focus:border-blue-500 focus:ring-blue-500"
                          placeholder="0"
                          min="0"
                          max="100"
                          step="0.1"
                        />
                        <span className="text-xs text-gray-500">%</span>
                      </div>
                    )}
                    
                    <span className="text-sm font-medium text-gray-900 min-w-[60px] text-right">
                      {formatCurrency(splitAmounts[flatmateId] || 0)}
                    </span>
                  </div>
                </div>
              );
            })}
            
            {!isValid && (
              <div className="p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                ⚠️ Split amounts don't match item cost. Difference: {formatCurrency(Math.abs(totalAssigned - item.cost))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Bills</h2>
        <button
          onClick={() => setShowAddForm(true)}
          disabled={state.flatmates.length === 0}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200 disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Bill
        </button>
      </div>

      {state.flatmates.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <p className="text-sm text-yellow-800">
            You need to add flatmates first before creating bills.
          </p>
        </div>
      )}

      {showAddForm && (
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Add New Bill</h3>
            <button
              onClick={() => setShowAddForm(false)}
              className="p-1 hover:bg-gray-100 rounded-md"
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="storeName" className="block text-sm font-medium text-gray-700 mb-1">
                  Store Name *
                </label>
                <input
                  type="text"
                  id="storeName"
                  value={formData.storeName}
                  onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border px-3 py-2"
                  placeholder="e.g., D-Mart, Reliance Fresh"
                  required
                />
              </div>
              <div>
                <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  id="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border px-3 py-2"
                  required
                />
              </div>
              <div>
                <label htmlFor="paidBy" className="block text-sm font-medium text-gray-700 mb-1">
                  Paid By *
                </label>
                <select
                  id="paidBy"
                  value={formData.paidBy}
                  onChange={(e) => setFormData({ ...formData, paidBy: e.target.value })}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border px-3 py-2"
                  required
                >
                  <option value="">Select flatmate</option>
                  {state.flatmates.map(flatmate => (
                    <option key={flatmate.id} value={flatmate.id}>
                      {flatmate.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-md font-semibold text-gray-900">Items</h4>
                <button
                  type="button"
                  onClick={addNewItem}
                  className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-blue-600 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Item
                </button>
              </div>

              {items.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-md border-2 border-dashed border-gray-300">
                  <p className="text-sm text-gray-500">No items added yet. Click "Add Item" to start.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {items.map((item, index) => (
                    <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-start mb-4">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Item Name *
                          </label>
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => updateItem(index, 'name', e.target.value)}
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border px-2 py-1 text-sm"
                            placeholder="e.g., Milk, Bread"
                            required
                          />
                        </div>
                        
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Cost (₹) *
                          </label>
                          <input
                            type="number"
                            value={item.cost || ''}
                            onChange={(e) => updateItem(index, 'cost', parseFloat(e.target.value) || 0)}
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border px-2 py-1 text-sm"
                            placeholder="0.00"
                            min="0"
                            step="0.01"
                            required
                          />
                        </div>
                        
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Category
                          </label>
                          <input
                            type="text"
                            value={item.category}
                            onChange={(e) => updateItem(index, 'category', e.target.value)}
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 border px-2 py-1 text-sm"
                            placeholder="General"
                          />
                        </div>
                        
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="p-1 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-md"
                            title="Remove item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      
                      {item.cost > 0 && renderSplitControls(item, index)}
                    </div>
                  ))}
                  
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                    <span className="font-medium text-gray-900">Total Amount:</span>
                    <span className="text-lg font-bold text-blue-600">
                      {formatCurrency(items.reduce((sum, item) => sum + item.cost, 0))}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 border border-gray-300 rounded-md shadow-sm hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={items.length === 0 || !formData.storeName.trim() || !formData.paidBy}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Add Bill
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {state.bills.length === 0 ? (
          <div className="text-center py-12">
            <Receipt className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No bills</h3>
            <p className="mt-1 text-sm text-gray-500">
              {state.flatmates.length === 0 
                ? "Add flatmates first, then start adding your bills."
                : "Start by adding your first bill."
              }
            </p>
          </div>
        ) : (
          state.bills.map(bill => {
            const payer = state.flatmates.find(f => f.id === bill.paidBy);
            return (
              <div key={bill.id} className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{bill.storeName}</h3>
                    <p className="text-sm text-gray-500">
                      Paid by {payer?.name} on {formatDate(bill.date)}
                    </p>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="text-xl font-bold text-gray-900">
                      {formatCurrency(bill.totalAmount)}
                    </span>
                    <button
                      onClick={() => handleRemoveBill(bill.id)}
                      className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-md transition-colors duration-200"
                      title="Delete bill"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  {bill.items.map(item => (
                    <div key={item.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <div className="flex-1">
                        <span className="font-medium">{item.name}</span>
                        <span className="ml-2 text-sm text-gray-500">
                          ({item.splitType.replace(/([A-Z])/g, ' $1').toLowerCase()} • {item.sharedBy.length} people)
                        </span>
                      </div>
                      <span className="font-medium">{formatCurrency(item.cost)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}