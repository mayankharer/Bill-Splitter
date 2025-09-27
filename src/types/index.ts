export interface Flatmate {
  id: string;
  name: string;
  nickname?: string;
  avatar?: string;
  createdAt: string;
}

export interface BillItem {
  id: string;
  name: string;
  cost: number;
  quantity: number;
  category: string;
  splitType: 'evenly' | 'amounts' | 'shares' | 'percentages';
  splitData: {
    [flatmateId: string]: {
      amount?: number;
      shares?: number;
      percentage?: number;
    };
  };
  sharedBy: string[]; // flatmate IDs
}

export interface Bill {
  id: string;
  storeName: string;
  date: string;
  items: BillItem[];
  paidBy: string; // flatmate ID
  totalAmount: number;
  createdAt: string;
}

export interface Balance {
  flatmateId: string;
  totalContribution: number;
  totalShare: number;
  balance: number; // positive = owed money, negative = owes money
}

export interface Settlement {
  from: string; // flatmate ID
  to: string; // flatmate ID
  amount: number;
}