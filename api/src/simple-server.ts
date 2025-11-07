import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env['PORT'] || 3001;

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

// Simple supplier endpoint
app.get('/api/supplier/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: [
      { id: 1, name: 'Test Supplier 1', description: 'Test Description 1' },
      { id: 2, name: 'Test Supplier 2', description: 'Test Description 2' }
    ]
  });
});

// Simple supplier account endpoint
app.get('/api/supplier-account/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: [
      { id: 1, supplier: 1, account_barcode: '123456789', account_name: 'Test Account 1' },
      { id: 2, supplier: 2, account_barcode: '987654321', account_name: 'Test Account 2' }
    ]
  });
});

// Simple food/ingredients endpoint
app.get('/api/food/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: [
      { id: 1, name: 'Test Ingredient 1', category: 'Vegetables', cost_per_pack: 2.50 },
      { id: 2, name: 'Test Ingredient 2', category: 'Meat', cost_per_pack: 5.00 }
    ]
  });
});

// Simple recipes endpoint
app.get('/api/recipes/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: [
      { id: 1, name: 'Test Recipe 1', description: 'A delicious test recipe' },
      { id: 2, name: 'Test Recipe 2', description: 'Another test recipe' }
    ]
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Simple API server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🏪 Suppliers: http://localhost:${PORT}/api/supplier/`);
});
