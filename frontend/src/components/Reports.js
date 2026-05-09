import React from 'react';

function Reports({ products, categories, getCategoryCount, settings }) {
  const lowStockProducts = products.filter(p => p.stock_quantity <= (settings?.lowStockThreshold || 5));
  const totalValue = products.reduce((sum, p) => sum + (p.price * p.stock_quantity), 0);

  const exportToCSV = () => {
    const csvData = products.map(p => `${p.name},${p.price},${p.stock_quantity},${p.category_name || ''}`).join('\n');
    const blob = new Blob([`Name,Price,Stock,Category\n${csvData}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'products_report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportToPDF = () => {
    window.print();
  };

  return (
    <div className="reports-container">
      <div className="reports-header">
        <h2>📊 Reports & Statistics</h2>
        <div className="export-buttons">
          <button onClick={exportToCSV} className="btn-export csv">📄 Export CSV</button>
          <button onClick={exportToPDF} className="btn-export pdf">🖨️ Print / PDF</button>
        </div>
      </div>
      
      <div className="stats-summary">
        <div className="summary-card">
          <div className="summary-icon">📦</div>
          <div className="summary-info">
            <h4>Total Products</h4>
            <p>{products.length}</p>
          </div>
        </div>
        <div className="summary-card warning">
          <div className="summary-icon">⚠️</div>
          <div className="summary-info">
            <h4>Low Stock Products</h4>
            <p>{lowStockProducts.length}</p>
          </div>
        </div>
        <div className="summary-card success">
          <div className="summary-icon">💰</div>
          <div className="summary-info">
            <h4>Inventory Value</h4>
            <p>{totalValue.toFixed(2)} {settings?.currency || 'DH'}</p>
          </div>
        </div>
      </div>
      
      <div className="low-stock-table">
        <h3>⚠️ Low Stock Products (Less than {settings?.lowStockThreshold || 5} units)</h3>
        <table>
          <thead>
            <tr><th>Product</th><th>Quantity</th><th>Price</th><th>Category</th></tr>
          </thead>
          <tbody>
            {lowStockProducts.map(p => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td className="low-stock">{p.stock_quantity}</td>
                <td>{p.price} {settings?.currency || 'DH'}</td>
                <td>{p.category_name || '-'}</td>
              </tr>
            ))}
            {lowStockProducts.length === 0 && (
              <tr><td colSpan="4" style={{ textAlign: 'center' }}>✅ All products have sufficient stock</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Reports;