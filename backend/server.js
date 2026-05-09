const express = require('express');
const cors = require('cors');
const pool = require('./src/db');
const { authenticate } = require('./src/middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ================= AUTH ROUTES =================
const authRoutes = require('./src/routes/authRoutes');
app.use('/api/auth', authRoutes);

// ================= PRODUCTS =================

// GET products - Sorted by display_order
app.get('/api/products', authenticate, async (req, res) => {
  const { category_id } = req.query;
  
  try {
    let query = `
      SELECT p.*, c.name as category_name 
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
    `;
    
    const params = [];
    if (category_id && category_id !== 'null') {
      query += ` WHERE p.category_id = $1`;
      params.push(category_id);
    }
    
    query += ` ORDER BY p.display_order ASC NULLS LAST, p.id ASC`;
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error("GET PRODUCTS ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST product - Alle Benutzer können Produkte erstellen
app.post('/api/products', authenticate, async (req, res) => {
  const {
    name,
    description,
    price,
    stock_quantity,
    category_id,
    sku,
    image_url
  } = req.body;

  try {
    // Get the max display_order for this category
    const maxOrder = await pool.query(
      'SELECT COALESCE(MAX(display_order), 0) as max FROM products WHERE category_id = $1',
      [category_id || null]
    );
    const newOrder = maxOrder.rows[0].max + 1;
    
    const result = await pool.query(
      `INSERT INTO products 
      (name, description, price, stock_quantity, category_id, sku, image_url, display_order)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        name,
        description || null,
        Number(price),
        Number(stock_quantity),
        category_id ? Number(category_id) : null,
        sku || null,
        image_url || null,
        newOrder
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("PRODUCT ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// REORDER PRODUCTS - Alle Benutzer können neu ordnen
app.post('/api/products/reorder', authenticate, async (req, res) => {
  const { products, category_id } = req.body;
  
  console.log('📦 Reorder request received:', { productsCount: products?.length, category_id });
  
  if (!products || !Array.isArray(products)) {
    return res.status(400).json({ error: 'Products array is required' });
  }
  
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    for (let i = 0; i < products.length; i++) {
      const product = products[i];
      await client.query(
        'UPDATE products SET display_order = $1, updated_at = NOW() WHERE id = $2',
        [i, product.id]
      );
      console.log(`✅ Updated product ${product.id} to order ${i}`);
    }
    
    await client.query('COMMIT');
    console.log('🎉 Reorder completed successfully');
    res.json({ success: true, message: 'Products reordered successfully' });
    
  } catch (err) {
    await client.query('ROLLBACK');
    console.error("❌ REORDER ERROR:", err.message);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// UPDATE product - Alle Benutzer können Produkte bearbeiten
app.put('/api/products/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  const {
    name,
    description,
    price,
    stock_quantity,
    category_id,
    sku,
    image_url
  } = req.body;

  try {
    const result = await pool.query(
      `UPDATE products 
       SET name = $1, 
           description = $2, 
           price = $3, 
           stock_quantity = $4, 
           category_id = $5, 
           sku = $6, 
           image_url = $7,
           updated_at = NOW()
       WHERE id = $8
       RETURNING *`,
      [
        name,
        description || null,
        Number(price),
        Number(stock_quantity),
        category_id ? Number(category_id) : null,
        sku || null,
        image_url || null,
        id
      ]
    );

    res.json({ 
      success: true, 
      product: result.rows[0],
      message: 'Product updated successfully'
    });
  } catch (err) {
    console.error("UPDATE PRODUCT ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE product - Alle Benutzer können Produkte löschen
app.delete('/api/products/:id', authenticate, async (req, res) => {
  const { id } = req.params;

  try {
    const checkProduct = await pool.query(
      'SELECT name FROM products WHERE id = $1',
      [id]
    );

    if (checkProduct.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const productName = checkProduct.rows[0].name;
    await pool.query('DELETE FROM products WHERE id = $1', [id]);

    res.json({ 
      success: true, 
      message: `Product "${productName}" deleted successfully`
    });
  } catch (err) {
    console.error("DELETE PRODUCT ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// PATCH stock - Alle Benutzer können Stock verwalten
app.patch('/api/products/:id/stock', authenticate, async (req, res) => {
  const { id } = req.params;
  const { quantity_change, reason } = req.body;

  if (quantity_change === undefined || !reason) {
    return res.status(400).json({ error: 'Quantity change and reason are required' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const productResult = await client.query(
      'SELECT stock_quantity FROM products WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (productResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Product not found' });
    }

    const currentStock = productResult.rows[0].stock_quantity;
    const newStock = currentStock + quantity_change;

    if (newStock < 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: "Insufficient stock" });
    }

    await client.query(
      'UPDATE products SET stock_quantity = $1, updated_at = NOW() WHERE id = $2',
      [newStock, id]
    );

    await client.query('COMMIT');

    res.json({ 
      success: true, 
      new_stock: newStock,
      message: `Stock ${quantity_change > 0 ? 'increased' : 'decreased'} by ${Math.abs(quantity_change)}`
    });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error("STOCK UPDATE ERROR:", err.message);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// ================= CATEGORIES =================

// GET categories - Alle Benutzer können Kategorien sehen
app.get('/api/categories', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM categories ORDER BY name ASC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error("CATEGORIES GET ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST category - Alle Benutzer können Kategorien erstellen
app.post('/api/categories', authenticate, async (req, res) => {
  const { name, description } = req.body;

  try {
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Category name is required" });
    }

    const result = await pool.query(
      `INSERT INTO categories (name, description)
       VALUES ($1, $2)
       RETURNING *`,
      [name.trim(), description || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("CATEGORY ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// DELETE category - Alle Benutzer können Kategorien löschen
app.delete('/api/categories/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  
  try {
    const checkCategory = await pool.query(
      'SELECT * FROM categories WHERE id = $1',
      [id]
    );
    
    if (checkCategory.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    const productsCount = await pool.query(
      'SELECT COUNT(*) FROM products WHERE category_id = $1',
      [id]
    );
    
    const productCount = parseInt(productsCount.rows[0].count);
    
    if (productCount > 0) {
      return res.status(400).json({ 
        error: `Cannot delete category with ${productCount} product(s). Please reassign or delete the products first.`,
        productCount: productCount
      });
    }
    
    await pool.query('DELETE FROM categories WHERE id = $1', [id]);
    
    res.json({ 
      success: true, 
      message: 'Category deleted successfully'
    });
    
  } catch (err) {
    console.error("DELETE CATEGORY ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ================= SERVER START =================
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});