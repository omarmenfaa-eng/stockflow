import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  fetchProducts,
  updateStock,
  createProduct,
  updateProduct,
  deleteProduct,
  fetchCategories,
  createCategory,
  deleteCategory,
  reorderProducts,
  getCurrentUser,
  logout,
} from './api';

import Login from './components/Login';
import Register from './components/Register';
import ProtectedRoute from './components/ProtectedRoute';
import Reports from './components/Reports';
import Settings from './components/Settings';
import Subscription from './components/Subscription';

import 'bootstrap/dist/css/bootstrap.min.css';
import "./App.css";

// ==================== SORTABLE PRODUCT CARD COMPONENT ====================
function SortableProductCard({ product, onEdit, onDelete, onStockChange, isUpdating, canEdit, canDelete }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: product.id.toString() });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    cursor: 'grab',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="product-wrapper"
    >
      <div className="product-card">
        <div className="card-body">
          <div className="card-header-flex">
            <div className="drag-handle-wrapper">
              <span className="drag-handle">⋮⋮</span>
              <h5 className="card-title">{product.name}</h5>
            </div>
            {canDelete && (
              <div className="card-actions-buttons">
                <button className="icon-btn edit-btn" onClick={() => onEdit(product)}>✏️</button>
                <button className="icon-btn delete-btn" onClick={() => onDelete(product.id, product.name)}>🗑️</button>
              </div>
            )}
          </div>

          {product.image_url && (
            <div className="image-wrapper">
              <img src={product.image_url} alt={product.name} className="product-image" />
            </div>
          )}

          <div className="category-badge">
            <span>{product.category_name || "Uncategorized"}</span>
          </div>

          <div className="price-section">
            <span className="price-label">Price</span>
            <span className="price-value">{product.price} DH</span>
          </div>

          <div className="stock-section">
            <div className="stock-info">
              <span className="stock-label">Stock Quantity</span>
              <span className={`stock-value ${product.stock_quantity <= 5 ? 'low' : 'high'}`}>
                {product.stock_quantity}
              </span>
            </div>
            {product.stock_quantity <= 5 && <div className="low-stock-alert">⚠️ Low Stock Alert</div>}
          </div>

          {canEdit && (
            <div className="action-buttons-group">
              <button
                className="action-btn stock-add"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onStockChange(product.id, product.stock_quantity, +1, "RESTOCK");
                }}
                disabled={isUpdating}
              >➕ Add Stock</button>
              <button
                className="action-btn stock-sell"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onStockChange(product.id, product.stock_quantity, -1, "SALE");
                }}
                disabled={product.stock_quantity === 0 || isUpdating}
              >➖ Sell Item</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== APP CONTENT COMPONENT ====================
function AppContent({ darkMode, setDarkMode }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryCounts, setCategoryCounts] = useState({});
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [updatingStockId, setUpdatingStockId] = useState(null);
  const [isReordering, setIsReordering] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('products');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriceMin, setFilterPriceMin] = useState('');
  const [filterPriceMax, setFilterPriceMax] = useState('');
  const [filterStock, setFilterStock] = useState('all');
  const [settings, setSettings] = useState({
    lowStockThreshold: 5,
    currency: 'DH',
    notifications: true,
  });
  const [formData, setFormData] = useState({
    name: '', description: '', price: '', stock_quantity: '',
    category_id: '', sku: '', image_url: ''
  });

  const scrollPositionRef = useRef(0);

  // Load saved settings
  useEffect(() => {
    const savedSettings = localStorage.getItem('app_settings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
  }, []);

  // Sensors for drag and drop
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Permissions - ALL USERS HAVE ADMIN RIGHTS
  const canEdit = true;
  const canDelete = true;
  const canAddProduct = true;
  const canAddCategory = true;
  const canDeleteCategory = true;

  // Load data functions
  const loadAllProductsForCounts = useCallback(async () => {
    try {
      const res = await fetchProducts();
      const allProducts = res.data;
      const counts = {};
      allProducts.forEach(product => {
        const catId = product.category_id || 'uncategorized';
        counts[catId] = (counts[catId] || 0) + 1;
      });
      setCategoryCounts(counts);
    } catch (err) {
      console.error("Failed to load product counts:", err);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchProducts(selectedCategory);
      setProducts(res.data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  const loadCategories = useCallback(async () => {
    try {
      const res = await fetchCategories();
      setCategories([{ id: null, name: "All Products" }, ...res.data]);
    } catch (err) {
      console.error("Failed to load categories");
    }
  }, []);

  const refreshCounts = useCallback(async () => {
    await loadAllProductsForCounts();
  }, [loadAllProductsForCounts]);

  // Filter products
  const filterProducts = (productsList) => {
    let filtered = [...productsList];
    if (searchTerm) {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.category_name && p.category_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    if (filterPriceMin) filtered = filtered.filter(p => p.price >= Number(filterPriceMin));
    if (filterPriceMax) filtered = filtered.filter(p => p.price <= Number(filterPriceMax));
    if (filterStock === 'low') filtered = filtered.filter(p => p.stock_quantity <= settings.lowStockThreshold);
    else if (filterStock === 'high') filtered = filtered.filter(p => p.stock_quantity > settings.lowStockThreshold);
    else if (filterStock === 'out') filtered = filtered.filter(p => p.stock_quantity === 0);
    return filtered;
  };

  const filteredProducts = filterProducts(products);

  // Statistics
  const getStatistics = () => ({
    totalProducts: products.length,
    lowStock: products.filter(p => p.stock_quantity <= settings.lowStockThreshold).length,
    outOfStock: products.filter(p => p.stock_quantity === 0).length,
    totalValue: products.reduce((sum, p) => sum + (p.price * p.stock_quantity), 0),
    categoriesCount: categories.length - 1
  });

  const stats = getStatistics();

  // Effects
  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    loadCategories();
    loadAllProductsForCounts();
  }, [loadCategories, loadAllProductsForCounts]);

  useEffect(() => {
    if (selectedCategory !== undefined) loadProducts();
  }, [selectedCategory, loadProducts]);

  // Helper functions
  const saveScrollPosition = () => { scrollPositionRef.current = window.scrollY; };
  const restoreScrollPosition = () => { setTimeout(() => window.scrollTo(0, scrollPositionRef.current), 50); };

  // Drag and drop
  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over) return;
    if (active.id !== over.id) {
      const oldIndex = products.findIndex((p) => p.id.toString() === active.id);
      const newIndex = products.findIndex((p) => p.id.toString() === over.id);
      if (oldIndex === -1 || newIndex === -1) return;
      const reorderedProducts = arrayMove(products, oldIndex, newIndex);
      setProducts(reorderedProducts);
      const updatedProducts = reorderedProducts.map((product, index) => ({ id: product.id, display_order: index }));
      setIsReordering(true);
      try {
        await reorderProducts(updatedProducts, selectedCategory);
        await refreshCounts();
      } catch (err) {
        console.error('Failed to save order:', err);
        alert('Failed to save new order. Reloading...');
        await loadProducts();
      } finally { setIsReordering(false); }
    }
  };

  // Stock management
  const handleStockChange = async (id, currentStock, change, reason) => {
    const newQuantity = currentStock + change;
    if (newQuantity < 0) { alert("Stock cannot be negative!"); return; }
    saveScrollPosition();
    setUpdatingStockId(id);
    try {
      await updateStock(id, change, reason);
      setProducts(prevProducts => prevProducts.map(product =>
        product.id === id ? { ...product, stock_quantity: product.stock_quantity + change } : product
      ));
    } catch (err) {
      console.error("Stock update error:", err);
      alert(err.response?.data?.error || "Stock update failed");
      await loadProducts();
    } finally {
      setUpdatingStockId(null);
      restoreScrollPosition();
    }
  };

  // Form handlers
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleCategoryChange = (e) => setCategoryForm({ ...categoryForm, [e.target.name]: e.target.value });

  // Open modal functions with reset
  const openAddProductModal = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      stock_quantity: '',
      category_id: '',
      sku: '',
      image_url: ''
    });
    setShowModal(true);
  };

  const openAddCategoryModal = () => {
    setCategoryForm({ name: '', description: '' });
    setShowCategoryModal(true);
  };

  // Product CRUD
  const handleAddProduct = async () => {
    saveScrollPosition();
    try {
      await createProduct({
        ...formData,
        price: Number(formData.price),
        stock_quantity: Number(formData.stock_quantity),
        category_id: formData.category_id ? Number(formData.category_id) : null
      });
      setShowModal(false);
      setFormData({
        name: '', description: '', price: '', stock_quantity: '',
        category_id: '', sku: '', image_url: ''
      });
      await loadProducts();
      await refreshCounts();
      alert("Product added successfully!");
      restoreScrollPosition();
    } catch (err) { alert(err.response?.data?.error || "Failed to add product"); }
  };

  const handleEditClick = (product) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price,
      stock_quantity: product.stock_quantity,
      category_id: product.category_id || '',
      sku: product.sku || '',
      image_url: product.image_url || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateProduct = async () => {
    if (!window.confirm('Are you sure you want to update this product?')) return;
    saveScrollPosition();
    try {
      setUpdating(true);
      await updateProduct(selectedProduct.id, {
        ...formData,
        price: Number(formData.price),
        stock_quantity: Number(formData.stock_quantity),
        category_id: formData.category_id ? Number(formData.category_id) : null
      });
      setShowEditModal(false);
      setSelectedProduct(null);
      await loadProducts();
      await loadCategories();
      await refreshCounts();
      alert("Product updated successfully!");
      restoreScrollPosition();
    } catch (err) { alert(err.response?.data?.error || "Failed to update product"); }
    finally { setUpdating(false); }
  };

  const handleDeleteProduct = async (productId, productName) => {
    if (!window.confirm(`Are you sure you want to delete "${productName}"?`)) return;
    saveScrollPosition();
    try {
      await deleteProduct(productId);
      await loadProducts();
      await refreshCounts();
      alert("Product deleted successfully!");
      restoreScrollPosition();
    } catch (err) { alert(err.response?.data?.error || "Failed to delete product"); }
  };

  // Category CRUD
  const handleAddCategory = async () => {
    if (!categoryForm.name.trim()) { alert("Category name is required!"); return; }
    saveScrollPosition();
    try {
      await createCategory(categoryForm);
      setShowCategoryModal(false);
      setCategoryForm({ name: '', description: '' });
      await loadCategories();
      alert("Category added successfully!");
      restoreScrollPosition();
    } catch (err) { alert(err.response?.data?.error || "Failed to add category"); }
  };

  const handleDeleteCategory = async (categoryId, categoryName) => {
    if (categoryId === null) { alert("Cannot delete 'All Products' category!"); return; }
    const productCount = categoryCounts[categoryId] || 0;
    let confirmMessage = `Are you sure you want to delete "${categoryName}"?`;
    if (productCount > 0) confirmMessage = `⚠️ WARNING: This category has ${productCount} product(s).\n\nDelete anyway?`;
    if (!window.confirm(confirmMessage)) return;
    saveScrollPosition();
    try {
      await deleteCategory(categoryId);
      if (selectedCategory === categoryId) setSelectedCategory(null);
      await loadCategories();
      await refreshCounts();
      await loadProducts();
      alert(`Category "${categoryName}" deleted successfully!`);
      restoreScrollPosition();
    } catch (err) { alert(err.response?.data?.error || "Failed to delete category"); }
  };

  const handleLogout = () => { logout(); };
  
  const getCategoryCount = (categoryId) => {
    if (categoryId === null) return Object.values(categoryCounts).reduce((a, b) => a + b, 0);
    return categoryCounts[categoryId] || 0;
  };

  if (loading && categories.length === 0) return <div className="text-center mt-5">Loading...</div>;
  if (error) return <div className="alert alert-danger text-center">{error}</div>;

  return (
    <div className="container">
      {/* User Menu */}
      <div className="user-menu">
        <span>👋 Hello, {user?.username || 'Guest'}</span>
        <span className="user-role">👑 Admin</span>
        <button 
          onClick={() => setDarkMode(!darkMode)} 
          className="theme-toggle"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>
        <button onClick={handleLogout} className="logout-btn">🚪 Logout</button>
      </div>

      {/* Brand Header */}
      <div className="header-section">
        <div className="logo-container">
          <div className="logo-icon">
            <div className="logo-box">
              <span className="logo-letter">S</span>
              <span className="logo-arrow">→</span>
              <span className="logo-letter">F</span>
            </div>
            <div className="logo-icons">
              <span className="logo-emoji">🏪</span>
              <span className="logo-emoji">📊</span>
              <span className="logo-emoji">✅</span>
            </div>
          </div>
          <div className="logo-text">
            <h1>STOCKFLOW</h1>
            <p className="tagline">Smart Inventory Management</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="main-tabs">
        <button className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>📦 Products</button>
        <button className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}>📊 Reports</button>
        <button className={`tab-btn ${activeTab === 'subscription' ? 'active' : ''}`} onClick={() => setActiveTab('subscription')}>💳 Subscription</button>
        <button className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>⚙️ Settings</button>
      </div>

      {/* Tab Content */}
      {activeTab === 'subscription' && <Subscription user={user} />}
      {activeTab === 'reports' && <Reports products={products} categories={categories} getCategoryCount={getCategoryCount} settings={settings} />}
      {activeTab === 'settings' && <Settings user={user} settings={settings} setSettings={setSettings} />}

      {activeTab === 'products' && (
        <>
          {/* Stats Bar */}
          <div className="stats-bar">
            <div className="stat-card"><div className="stat-label">Total Products</div><div className="stat-value">{stats.totalProducts}<span className="stat-unit">items</span></div></div>
            <div className="stat-card"><div className="stat-label">Categories</div><div className="stat-value">{stats.categoriesCount}<span className="stat-unit">types</span></div></div>
            <div className="stat-card"><div className="stat-label">Low Stock</div><div className="stat-value">{stats.lowStock}<span className="stat-unit">items</span></div></div>
            <div className="stat-card"><div className="stat-label">Total Value</div><div className="stat-value">{stats.totalValue.toFixed(0)}<span className="stat-unit">{settings.currency}</span></div></div>
          </div>

          {/* Action Buttons with RESET */}
          <div className="action-buttons">
            {canAddProduct && <button className="btn btn-primary" onClick={openAddProductModal}>➕ Add Product</button>}
            {canAddCategory && <button className="btn btn-outline-primary" onClick={openAddCategoryModal}>📁 Add Category</button>}
          </div>

          {/* Search & Filters */}
          <div className="search-filters">
            <div className="search-box">
              <input type="text" placeholder="🔍 Search products..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="search-input" />
            </div>
            <div className="filters-row">
              <input type="number" placeholder="Min Price" value={filterPriceMin} onChange={(e) => setFilterPriceMin(e.target.value)} className="filter-input" />
              <input type="number" placeholder="Max Price" value={filterPriceMax} onChange={(e) => setFilterPriceMax(e.target.value)} className="filter-input" />
              <select value={filterStock} onChange={(e) => setFilterStock(e.target.value)} className="filter-select">
                <option value="all">All Products</option>
                <option value="low">Low Stock (≤{settings.lowStockThreshold})</option>
                <option value="high">Good Stock</option>
                <option value="out">Out of Stock</option>
              </select>
              <button onClick={() => { setSearchTerm(''); setFilterPriceMin(''); setFilterPriceMax(''); setFilterStock('all'); }} className="clear-filters">🗑️ Clear</button>
            </div>
          </div>

          {/* Category Tabs */}
          <ul className="nav-tabs">
            {categories.map(category => (
              <li className="nav-item" key={category.id || 'all'}>
                <div className="tab-wrapper">
                  <button className={`nav-link ${selectedCategory === category.id ? 'active' : ''}`} onClick={() => setSelectedCategory(category.id)}>
                    {category.name}<span className="badge">{getCategoryCount(category.id)}</span>
                  </button>
                  {canDeleteCategory && category.id !== null && (
                    <button className="category-delete" onClick={() => handleDeleteCategory(category.id, category.name)}>🗑️</button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {isReordering && <div className="alert alert-info">Saving order...</div>}
          <p className="drag-tip">💡 Tip: Drag the ⋮⋮ icon to reorder products</p>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={products.map(p => p.id.toString())} strategy={rectSortingStrategy}>
              <div className="products-grid">
                {filteredProducts.length === 0 ? (
                  <div className="empty-state"><div className="empty-icon">📦</div><h3>No Products Found</h3><p>Try changing your search or filters</p></div>
                ) : (
                  filteredProducts.map((product) => (
                    <SortableProductCard
                      key={product.id}
                      product={product}
                      onEdit={handleEditClick}
                      onDelete={handleDeleteProduct}
                      onStockChange={handleStockChange}
                      isUpdating={updatingStockId === product.id}
                      canEdit={canEdit}
                      canDelete={canDelete}
                    />
                  ))
                )}
              </div>
            </SortableContext>
          </DndContext>
        </>
      )}

      {/* Add Product Modal */}
      {showModal && (
        <div className="modal">
          <div className="modal-dialog">
            <div className="modal-content">
              <h4>✨ Add New Product</h4>
              <input className="form-control mb-2" name="name" placeholder="Product Name *" onChange={handleChange} value={formData.name} />
              <textarea className="form-control mb-2" name="description" placeholder="Description" onChange={handleChange} value={formData.description} />
              <input className="form-control mb-2" name="price" type="number" step="0.01" placeholder="Price *" onChange={handleChange} value={formData.price} />
              <input className="form-control mb-2" name="stock_quantity" type="number" placeholder="Initial Stock" onChange={handleChange} value={formData.stock_quantity} />
              <input className="form-control mb-2" name="sku" placeholder="SKU (optional)" onChange={handleChange} value={formData.sku} />
              <input className="form-control mb-2" name="image_url" placeholder="Image URL" onChange={handleChange} value={formData.image_url} />
              <select className="form-control mb-2" name="category_id" onChange={handleChange} value={formData.category_id}>
                <option value="">Select Category</option>
                {categories.filter(c => c.id !== null).map(cat => <option key={cat.id} value={cat.id}>{cat.name} ({getCategoryCount(cat.id)} products)</option>)}
              </select>
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleAddProduct}>Save Product</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {showEditModal && (
        <div className="modal">
          <div className="modal-dialog">
            <div className="modal-content">
              <h4>✏️ Edit Product</h4>
              <p className="product-id">Product ID: {selectedProduct?.id}</p>
              <input className="form-control mb-2" name="name" placeholder="Product Name *" onChange={handleChange} value={formData.name} />
              <textarea className="form-control mb-2" name="description" placeholder="Description" onChange={handleChange} value={formData.description} />
              <input className="form-control mb-2" name="price" type="number" step="0.01" placeholder="Price *" onChange={handleChange} value={formData.price} />
              <input className="form-control mb-2" name="stock_quantity" type="number" placeholder="Stock Quantity" onChange={handleChange} value={formData.stock_quantity} />
              <input className="form-control mb-2" name="sku" placeholder="SKU" onChange={handleChange} value={formData.sku} />
              <input className="form-control mb-2" name="image_url" placeholder="Image URL" onChange={handleChange} value={formData.image_url} />
              <select className="form-control mb-2" name="category_id" onChange={handleChange} value={formData.category_id}>
                <option value="">Select Category</option>
                {categories.filter(c => c.id !== null).map(cat => <option key={cat.id} value={cat.id}>{cat.name} ({getCategoryCount(cat.id)} products)</option>)}
              </select>
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleUpdateProduct} disabled={updating}>{updating ? 'Updating...' : 'Update Product'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {showCategoryModal && (
        <div className="modal">
          <div className="modal-dialog">
            <div className="modal-content">
              <h4>📁 Add Category</h4>
              <input className="form-control mb-2" name="name" placeholder="Category Name *" onChange={handleCategoryChange} value={categoryForm.name} />
              <textarea className="form-control mb-2" name="description" placeholder="Description" onChange={handleCategoryChange} value={categoryForm.description} />
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowCategoryModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleAddCategory}>Save Category</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== THEME WRAPPER COMPONENT ====================
function ThemeWrapper({ children }) {
  const [darkMode, setDarkMode] = useState(true);

  // Apply dark/light mode to body - THIS RUNS FOR EVERY PAGE (including login)
  useEffect(() => {
    if (darkMode) {
      document.body.classList.remove('light-mode');
    } else {
      document.body.classList.add('light-mode');
    }
  }, [darkMode]);

  return children({ darkMode, setDarkMode });
}

// ==================== MAIN APP WITH ROUTING ====================
function App() {
  const token = localStorage.getItem('token');
  
  return (
    <ThemeWrapper>
      {({ darkMode, setDarkMode }) => (
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={
              token ? (
                <ProtectedRoute>
                  <AppContent darkMode={darkMode} setDarkMode={setDarkMode} />
                </ProtectedRoute>
              ) : (
                <Navigate to="/login" replace />
              )
            } />
          </Routes>
        </BrowserRouter>
      )}
    </ThemeWrapper>
  );
}

export default App;