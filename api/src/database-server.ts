import express from 'express';
import cors from 'cors';
import { Pool } from 'pg';

const app = express();
const PORT = process.env['PORT'] || 3001;

// Database connection
const pool = new Pool({
  host: 'localhost',
  port: 15432,
  database: 'djangodb',
  user: 'djangouser',
  password: 'zintli_db_pass_2024_secure',
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
});

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env['NODE_ENV'] || 'development'
  });
});

// Food/Ingredients endpoint
app.get('/api/food/', async (_req, res) => {
  try {
    const result = await pool.query('SELECT id, name, description FROM cookbook_food ORDER BY name');
    res.status(200).json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({
      success: false,
      error: 'Database error'
    });
  }
});

// Recipes endpoint
app.get('/api/recipes/', async (_req, res) => {
  try {
    const result = await pool.query('SELECT id, name, description FROM cookbook_recipe ORDER BY name');
    res.status(200).json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Database error:', error);
    res.status(500).json({
      success: false,
      error: 'Database error'
    });
  }
});

// Supplier endpoint (mock data for now since no supplier table exists)
app.get('/api/supplier/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: [
      { id: 1, name: 'Test Supplier 1', description: 'Test Description 1' },
      { id: 2, name: 'Test Supplier 2', description: 'Test Description 2' }
    ]
  });
});

// Supplier account endpoint (mock data for now)
app.get('/api/supplier-account/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: [
      { id: 1, supplier: 1, account_barcode: '123456789', account_name: 'Test Account 1' },
      { id: 2, supplier: 2, account_barcode: '987654321', account_name: 'Test Account 2' }
    ]
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Database API server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🍎 Food: http://localhost:${PORT}/api/food/`);
  console.log(`👨‍🍳 Recipes: http://localhost:${PORT}/api/recipes/`);
});
