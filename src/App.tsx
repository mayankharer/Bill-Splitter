import React from 'react';
import { AppProvider } from './context/AppContext';
import Navigation from './components/Navigation';
import Dashboard from './components/Dashboard';
import FlatmateManager from './components/FlatmateManager';
import BillManager from './components/BillManager';
import { useApp } from './context/AppContext';

function AppContent() {
  const { state } = useApp();

  const renderContent = () => {
    switch (state.selectedTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'flatmates':
        return <FlatmateManager />;
      case 'bills':
        return <BillManager />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderContent()}
      </main>
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;