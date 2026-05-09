import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

function Reports({ products, categories, getCategoryCount }) {
  const lowStockProducts = products.filter(p => p.stock_quantity <= 5);
  const totalValue = products.reduce((sum, p) => sum + (p.price * p.stock_quantity), 0);
  
  const stockData = products.slice(0, 15).map(p => ({
    name: p.name.length > 20 ? p.name.substring(0, 20) + '...' : p.name,
    stock: p.stock_quantity
  }));
  
  const categoryData = categories.filter(c => c.id !== null).map(cat => ({
    name: cat.name,
    value: getCategoryCount(cat.id)
  })).filter(item => item.value > 0);
  
  const COLORS = ['#00f2fe', '#a855f7', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#06b6d4', '#ec4899'];
  
  const exportToCSV = () => {
    const csv = products.map(p => `${p.name},${p.price},${p.stock_quantity},${p.category_name || ''}`).join('\n');
    const blob = new Blob([`Name,Price,Stock,Category\n${csv}`], { type: 'text/csv' });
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
        <h2>📊 التقارير والإحصائيات</h2>
        <div className="export-buttons">
          <button onClick={exportToCSV} className="btn-export csv">📄 تصدير CSV</button>
          <button onClick={exportToPDF} className="btn-export pdf">🖨️ طباعة / PDF</button>
        </div>
      </div>
      
      <div className="stats-summary">
        <div className="summary-card">
          <div className="summary-icon">📦</div>
          <div className="summary-info">
            <h4>إجمالي المنتجات</h4>
            <p>{products.length}</p>
          </div>
        </div>
        <div className="summary-card warning">
          <div className="summary-icon">⚠️</div>
          <div className="summary-info">
            <h4>منتجات منخفضة</h4>
            <p>{lowStockProducts.length}</p>
          </div>
        </div>
        <div className="summary-card success">
          <div className="summary-icon">💰</div>
          <div className="summary-info">
            <h4>قيمة المخزون</h4>
            <p>{totalValue.toFixed(2)} DH</p>
          </div>
        </div>
      </div>
      
      <div className="charts-container">
        <div className="chart-card">
          <h3>📊 مخزون المنتجات</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={stockData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} tick={{ fill: '#ccc', fontSize: 10 }} />
              <YAxis tick={{ fill: '#ccc' }} />
              <Tooltip contentStyle={{ backgroundColor: '#1a2350', border: 'none', borderRadius: 8, color: '#fff' }} />
              <Legend />
              <Bar dataKey="stock" fill="#00f2fe" name="كمية المخزون" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        {categoryData.length > 0 && (
          <div className="chart-card">
            <h3>🥧 توزيع المنتجات حسب الفئة</h3>
            <ResponsiveContainer width="100%" height={400}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={120}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
      
      <div className="low-stock-table">
        <h3>⚠️ المنتجات المنخفضة (أقل من 5 قطع)</h3>
        <table>
          <thead>
            <tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>الفئة</th></tr>
          </thead>
          <tbody>
            {lowStockProducts.map(p => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td className="low-stock">{p.stock_quantity}</td>
                <td>{p.price} DH</td>
                <td>{p.category_name || '-'}</td>
              </tr>
            ))}
            {lowStockProducts.length === 0 && (
              <tr><td colSpan="4" style={{ textAlign: 'center' }}>✅ جميع المنتجات متوفرة بكميات جيدة</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Reports;