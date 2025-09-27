import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { Flatmate, Bill, Balance, Settlement } from '../types';

interface AppState {
  flatmates: Flatmate[];
  bills: Bill[];
  selectedTab: string;
}

type AppAction =
  | { type: 'ADD_FLATMATE'; payload: Flatmate }
  | { type: 'REMOVE_FLATMATE'; payload: string }
  | { type: 'ADD_BILL'; payload: Bill }
  | { type: 'REMOVE_BILL'; payload: string }
  | { type: 'SET_TAB'; payload: string }
  | { type: 'LOAD_DATA'; payload: AppState };

const initialState: AppState = {
  flatmates: [],
  bills: [],
  selectedTab: 'dashboard',
};

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  balances: Balance[];
  settlements: Settlement[];
}>({
  state: initialState,
  dispatch: () => null,
  balances: [],
  settlements: [],
});

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'ADD_FLATMATE':
      return { ...state, flatmates: [...state.flatmates, action.payload] };
    case 'REMOVE_FLATMATE':
      return {
        ...state,
        flatmates: state.flatmates.filter(f => f.id !== action.payload),
      };
    case 'ADD_BILL':
      return { ...state, bills: [...state.bills, action.payload] };
    case 'REMOVE_BILL':
      return { ...state, bills: state.bills.filter(b => b.id !== action.payload) };
    case 'SET_TAB':
      return { ...state, selectedTab: action.payload };
    case 'LOAD_DATA':
      return action.payload;
    default:
      return state;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load data from localStorage on mount
  React.useEffect(() => {
    const saved = localStorage.getItem('flatmate-bills-data');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        dispatch({ type: 'LOAD_DATA', payload: data });
      } catch (error) {
        console.error('Error loading saved data:', error);
      }
    }
  }, []);

  // Save data to localStorage whenever state changes
  React.useEffect(() => {
    localStorage.setItem('flatmate-bills-data', JSON.stringify(state));
  }, [state]);

  // Calculate balances
  const balances = React.useMemo(() => {
    const balanceMap = new Map<string, Balance>();

    // Initialize balances for all flatmates
    state.flatmates.forEach(flatmate => {
      balanceMap.set(flatmate.id, {
        flatmateId: flatmate.id,
        totalContribution: 0,
        totalShare: 0,
        balance: 0,
      });
    });

    // Calculate contributions and shares
    state.bills.forEach(bill => {
      const payer = balanceMap.get(bill.paidBy);
      if (payer) {
        payer.totalContribution += bill.totalAmount;
      }

      bill.items.forEach(item => {
        // Calculate individual shares based on split type
        const calculateItemShare = (flatmateId: string): number => {
          switch (item.splitType) {
            case 'evenly':
              return item.cost / item.sharedBy.length;
            case 'amounts':
              return item.splitData[flatmateId]?.amount || 0;
            case 'shares':
              const totalShares = item.sharedBy.reduce((sum, id) => 
                sum + (item.splitData[id]?.shares || 1), 0);
              const shares = item.splitData[flatmateId]?.shares || 1;
              return (shares / totalShares) * item.cost;
            case 'percentages':
              const percentage = item.splitData[flatmateId]?.percentage || 0;
              return (percentage / 100) * item.cost;
            default:
              return 0;
          }
        };

        item.sharedBy.forEach(flatmateId => {
          const balance = balanceMap.get(flatmateId);
          if (balance) {
            balance.totalShare += calculateItemShare(flatmateId);
          }
        });
      });
    });

    // Calculate final balances
    Array.from(balanceMap.values()).forEach(balance => {
      balance.balance = balance.totalContribution - balance.totalShare;
    });

    return Array.from(balanceMap.values());
  }, [state.flatmates, state.bills]);

  // Calculate settlements
  const settlements = React.useMemo(() => {
    const creditors = balances.filter(b => b.balance > 0).sort((a, b) => b.balance - a.balance);
    const debtors = balances.filter(b => b.balance < 0).sort((a, b) => a.balance - b.balance);
    
    const settlements: Settlement[] = [];
    let i = 0, j = 0;

    while (i < creditors.length && j < debtors.length) {
      const creditor = creditors[i];
      const debtor = debtors[j];
      
      const amount = Math.min(creditor.balance, Math.abs(debtor.balance));
      
      if (amount > 0.01) { // Avoid tiny settlements
        settlements.push({
          from: debtor.flatmateId,
          to: creditor.flatmateId,
          amount,
        });
      }

      creditor.balance -= amount;
      debtor.balance += amount;

      if (creditor.balance < 0.01) i++;
      if (Math.abs(debtor.balance) < 0.01) j++;
    }

    return settlements;
  }, [balances]);

  return (
    <AppContext.Provider value={{ state, dispatch, balances, settlements }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);