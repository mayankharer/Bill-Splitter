import React from 'react';
import { TrendingUp, TrendingDown, Users, Receipt } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils/calculations';

export default function Dashboard() {
  const { state, balances, settlements } = useApp();

  const totalExpenses = state.bills.reduce((sum, bill) => sum + bill.totalAmount, 0);
  const averagePerPerson = state.flatmates.length > 0 ? totalExpenses / state.flatmates.length : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Receipt className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Bills</p>
              <p className="text-2xl font-bold text-gray-900">{state.bills.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Expenses</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalExpenses)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Users className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Flatmates</p>
              <p className="text-2xl font-bold text-gray-900">{state.flatmates.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <TrendingDown className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Avg per Person</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(averagePerPerson)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Balance Summary</h3>
          {balances.length === 0 ? (
            <p className="text-gray-500">No flatmates added yet.</p>
          ) : (
            <div className="space-y-3">
              {balances.map(balance => {
                const flatmate = state.flatmates.find(f => f.id === balance.flatmateId);
                if (!flatmate) return null;

                return (
                  <div key={balance.flatmateId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-blue-600">
                          {flatmate.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">{flatmate.name}</p>
                        <p className="text-xs text-gray-500">
                          Paid: {formatCurrency(balance.totalContribution)} | 
                          Share: {formatCurrency(balance.totalShare)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-semibold ${
                        balance.balance > 0 
                          ? 'text-green-600' 
                          : balance.balance < 0 
                          ? 'text-red-600' 
                          : 'text-gray-600'
                      }`}>
                        {balance.balance > 0 && '+'}
                        {formatCurrency(balance.balance)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {balance.balance > 0 
                          ? 'Gets back' 
                          : balance.balance < 0 
                          ? 'Owes' 
                          : 'Even'
                        }
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Settlement Required</h3>
          {settlements.length === 0 ? (
            <p className="text-green-600 font-medium">All settled up! 🎉</p>
          ) : (
            <div className="space-y-3">
              {settlements.map((settlement, index) => {
                const fromFlatmate = state.flatmates.find(f => f.id === settlement.from);
                const toFlatmate = state.flatmates.find(f => f.id === settlement.to);
                
                if (!fromFlatmate || !toFlatmate) return null;

                return (
                  <div key={index} className="flex items-center p-3 bg-red-50 rounded-lg border border-red-200">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        <span className="text-red-600">{fromFlatmate.name}</span>
                        {' '}owes{' '}
                        <span className="text-green-600">{toFlatmate.name}</span>
                      </p>
                      <p className="text-lg font-bold text-red-600">
                        {formatCurrency(settlement.amount)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {state.bills.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Bills</h3>
          <div className="space-y-3">
            {state.bills.slice(-5).reverse().map(bill => {
              const payer = state.flatmates.find(f => f.id === bill.paidBy);
              return (
                <div key={bill.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{bill.storeName}</p>
                    <p className="text-sm text-gray-500">
                      Paid by {payer?.name} • {bill.items.length} items
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{formatCurrency(bill.totalAmount)}</p>
                    <p className="text-sm text-gray-500">{new Date(bill.date).toLocaleDateString()}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}