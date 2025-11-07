import { Router } from 'express';
import { SupplierController } from '../controllers/supplierController';
import { authenticateToken } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';

const router = Router();
const supplierController = new SupplierController();

// Apply authentication middleware to all routes
router.use(authenticateToken);

// Supplier routes
router.post('/', 
  // validateRequest('body', 'createSupplier'),
  supplierController.createSupplier.bind(supplierController)
);

router.get('/', 
  supplierController.getSuppliers.bind(supplierController)
);

router.get('/:id', 
  supplierController.getSupplierById.bind(supplierController)
);

router.put('/:id', 
  validateRequest('body', 'updateSupplier'),
  supplierController.updateSupplier.bind(supplierController)
);

router.delete('/:id', 
  supplierController.deleteSupplier.bind(supplierController)
);

// Product routes
router.post('/products', 
  validateRequest('body', 'createProduct'),
  supplierController.createProduct.bind(supplierController)
);

router.get('/products', 
  supplierController.getProducts.bind(supplierController)
);

router.get('/products/:id', 
  supplierController.getProductById.bind(supplierController)
);

router.put('/products/:id', 
  validateRequest('body', 'updateProduct'),
  supplierController.updateProduct.bind(supplierController)
);

router.delete('/products/:id', 
  supplierController.deleteProduct.bind(supplierController)
);

// Order routes
router.post('/orders', 
  validateRequest('body', 'createOrder'),
  supplierController.createOrder.bind(supplierController)
);

router.get('/orders', 
  supplierController.getOrders.bind(supplierController)
);

router.get('/orders/:id', 
  supplierController.getOrderById.bind(supplierController)
);

router.patch('/orders/:id/status', 
  supplierController.updateOrderStatus.bind(supplierController)
);

// Delivery routes
router.post('/deliveries', 
  validateRequest('body', 'createDelivery'),
  supplierController.createDelivery.bind(supplierController)
);

router.get('/deliveries', 
  supplierController.getDeliveries.bind(supplierController)
);

router.patch('/deliveries/:id/status', 
  supplierController.updateDeliveryStatus.bind(supplierController)
);

// Invoice routes
router.post('/invoices', 
  validateRequest('body', 'createInvoice'),
  supplierController.createInvoice.bind(supplierController)
);

router.get('/invoices', 
  supplierController.getInvoices.bind(supplierController)
);

router.patch('/invoices/:id/status', 
  supplierController.updateInvoiceStatus.bind(supplierController)
);

// Price change routes
router.post('/price-changes', 
  validateRequest('body', 'createPriceChange'),
  supplierController.createPriceChange.bind(supplierController)
);

// Performance metrics routes
router.get('/performance-metrics', 
  supplierController.getPerformanceMetrics.bind(supplierController)
);

router.post('/performance-metrics/:supplierId/:locationId/:period', 
  supplierController.calculatePerformanceMetrics.bind(supplierController)
);

// Supplier account routes
router.get('/account', 
  supplierController.getSupplierAccounts.bind(supplierController)
);

router.post('/account', 
  supplierController.createSupplierAccount.bind(supplierController)
);

export default router;
