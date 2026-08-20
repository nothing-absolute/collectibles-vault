import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import ImageUpload from './components/ImageUpload';
import InventoryTable from './components/InventoryTable';
import LotBuilder from './components/LotBuilder';
import ItemDetail from './components/ItemDetail';

function App() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleItemCreated = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard refreshTrigger={refreshTrigger} />} />
          <Route 
            path="/upload" 
            element={<ImageUpload onItemCreated={handleItemCreated} />} 
          />
          <Route 
            path="/inventory" 
            element={<InventoryTable refreshTrigger={refreshTrigger} />} 
          />
          <Route path="/lots" element={<LotBuilder refreshTrigger={refreshTrigger} />} />
          <Route path="/item/:id" element={<ItemDetail />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
