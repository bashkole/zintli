import Joi from 'joi';

export const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]')).required()
    .messages({
      'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'
    }),
  firstName: Joi.string().min(1).max(100).optional().allow('', null),
  lastName: Joi.string().min(1).max(100).optional().allow('', null),
  organizationId: Joi.string().uuid().required(),
  roleId: Joi.string().uuid().required(),
});

export const signupSchema = Joi.object({
  organizationName: Joi.string().min(1).max(255).trim().required(),
  email: Joi.string().email().required(),
  firstName: Joi.string().min(0).max(100).optional().allow('', null),
  lastName: Joi.string().min(0).max(100).optional().allow('', null),
});

export const loginSchema = Joi.object({
  // Accept either email or username field (for backward compatibility)
  email: Joi.string().min(1).max(255).optional(),
  username: Joi.string().min(1).max(255).optional(),
  password: Joi.string().required(),
}).or('email', 'username'); // Require at least one of email or username

export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

export const verifyEmailSchema = Joi.object({
  token: Joi.string().required(),
});

export const requestPasswordResetSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  password: Joi.string().min(8).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]')).required()
    .messages({
      'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'
    }),
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]')).required()
    .messages({
      'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'
    }),
});

export const updateProfileSchema = Joi.object({
  firstName: Joi.string().min(1).max(100).optional(),
  lastName: Joi.string().min(1).max(100).optional(),
  phone: Joi.string().optional().allow(''),
  profileData: Joi.object().optional(),
  preferences: Joi.object().optional(),
});

export const createUserSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]'))
    .optional()
    .allow('', null)
    .messages({
      'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'
    }),
  firstName: Joi.string().min(1).max(100).required(),
  lastName: Joi.string().min(1).max(100).required(),
  roleId: Joi.string().uuid().required(),
  organizationId: Joi.string().uuid().optional(),
  phone: Joi.string().optional().allow(''),
});

export const assignToLocationSchema = Joi.object({
  userId: Joi.string().uuid().required(),
  locationId: Joi.string().uuid().required(),
});

export const unassignFromLocationSchema = Joi.object({
  userId: Joi.string().uuid().required(),
  locationId: Joi.string().uuid().required(),
});

export const createRoleSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  description: Joi.string().max(500).optional(),
  permissions: Joi.array().items(
    Joi.object({
      resource: Joi.string().required(),
      actions: Joi.array().items(Joi.string()).required(),
    })
  ).optional(),
});

export const updateRoleSchema = Joi.object({
  name: Joi.string().min(1).max(100).optional(),
  description: Joi.string().max(500).optional(),
  permissions: Joi.array().items(
    Joi.object({
      resource: Joi.string().required(),
      actions: Joi.array().items(Joi.string()).required(),
    })
  ).optional(),
});

export const assignRoleToUserSchema = Joi.object({
  userId: Joi.string().uuid().required(),
  roleId: Joi.string().uuid().required(),
});

export const createOrganizationSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  description: Joi.string().max(1000).optional(),
  settings: Joi.object().optional(),
});

export const updateOrganizationSchema = Joi.object({
  name: Joi.string().min(1).max(255).optional(),
  description: Joi.string().max(1000).optional(),
  settings: Joi.object().optional(),
});

export const createLocationSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  description: Joi.string().max(1000).optional(),
  address: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    postalCode: Joi.string().required(),
    country: Joi.string().required(),
  }).required(),
  settings: Joi.object().optional(),
});

export const updateLocationSchema = Joi.object({
  name: Joi.string().min(1).max(255).optional(),
  description: Joi.string().max(1000).optional(),
  address: Joi.object({
    street: Joi.string().optional(),
    city: Joi.string().optional(),
    state: Joi.string().optional(),
    postalCode: Joi.string().optional(),
    country: Joi.string().optional(),
  }).optional(),
  settings: Joi.object().optional(),
});

export const assignUserToLocationSchema = Joi.object({
  userId: Joi.string().uuid().required(),
});

export const createRecipeSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  description: Joi.string().max(1000).optional(),
  ingredients: Joi.array().items(
    Joi.object({
      name: Joi.string().required(),
      quantity: Joi.number().positive().required(),
      unit: Joi.string().required(),
      notes: Joi.string().optional(),
    })
  ).min(1).required(),
  instructions: Joi.array().items(
    Joi.object({
      step: Joi.number().positive().required(),
      instruction: Joi.string().required(),
      duration: Joi.number().min(0).optional(),
    })
  ).min(1).required(),
  servings: Joi.number().positive().default(1),
  prepTime: Joi.number().min(0).optional(),
  cookTime: Joi.number().min(0).optional(),
  difficulty: Joi.string().valid('EASY', 'MEDIUM', 'HARD').optional(),
  tags: Joi.array().items(Joi.string()).default([]),
  isShared: Joi.boolean().default(false),
  locationId: Joi.string().uuid().optional(),
});

export const updateRecipeSchema = Joi.object({
  name: Joi.string().min(1).max(255).optional(),
  description: Joi.string().max(1000).optional(),
  ingredients: Joi.array().items(
    Joi.object({
      name: Joi.string().required(),
      quantity: Joi.number().positive().required(),
      unit: Joi.string().required(),
      notes: Joi.string().optional(),
    })
  ).min(1).optional(),
  instructions: Joi.array().items(
    Joi.object({
      step: Joi.number().positive().required(),
      instruction: Joi.string().required(),
      duration: Joi.number().min(0).optional(),
    })
  ).min(1).optional(),
  servings: Joi.number().positive().optional(),
  prepTime: Joi.number().min(0).optional(),
  cookTime: Joi.number().min(0).optional(),
  difficulty: Joi.string().valid('EASY', 'MEDIUM', 'HARD').optional(),
  tags: Joi.array().items(Joi.string()).optional(),
  isShared: Joi.boolean().optional(),
});

// Supplier Management Validation Schemas
export const createSupplierSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  contactPerson: Joi.string().max(255).optional(),
  email: Joi.string().email().optional(),
  phone: Joi.string().max(50).optional(),
  address: Joi.object().optional(),
  notes: Joi.string().max(1000).optional(),
  accounts: Joi.array().items(
    Joi.object({
      locationId: Joi.string().uuid().required(),
      accountNumber: Joi.string().max(100).optional(),
      creditTerms: Joi.string().max(255).optional(),
      isActive: Joi.boolean().default(true)
    })
  ).optional()
});

export const updateSupplierSchema = Joi.object({
  name: Joi.string().min(1).max(255).optional(),
  contactPerson: Joi.string().max(255).optional(),
  email: Joi.string().email().optional(),
  phone: Joi.string().max(50).optional(),
  address: Joi.object().optional(),
  isActive: Joi.boolean().optional(),
  notes: Joi.string().max(1000).optional(),
  description: Joi.string().max(2000).optional().allow(''),
  logoUri: Joi.string().uri().optional().allow('', null),
  logo_uri: Joi.string().uri().optional().allow('', null),
  accounts: Joi.array().items(
    Joi.object({
      locationId: Joi.string().uuid().required(),
      accountNumber: Joi.string().max(100).optional(),
      creditTerms: Joi.string().max(255).optional(),
      isActive: Joi.boolean().default(true)
    })
  ).optional()
});

export const createProductSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  description: Joi.string().max(1000).optional(),
  category: Joi.string().min(1).max(100).required(),
  sku: Joi.string().max(100).optional(),
  unit: Joi.string().min(1).max(50).required()
});

export const updateProductSchema = Joi.object({
  name: Joi.string().min(1).max(255).optional(),
  description: Joi.string().max(1000).optional(),
  category: Joi.string().min(1).max(100).optional(),
  sku: Joi.string().max(100).optional(),
  unit: Joi.string().min(1).max(50).optional(),
  isActive: Joi.boolean().optional()
});

export const createOrderSchema = Joi.object({
  supplierId: Joi.string().uuid().required(),
  locationId: Joi.string().uuid().required(),
  notes: Joi.string().max(1000).optional(),
  expectedDate: Joi.date().iso().optional(),
  orderLines: Joi.array().items(
    Joi.object({
      productId: Joi.string().uuid().required(),
      quantity: Joi.number().integer().positive().required(),
      unitPrice: Joi.number().positive().required(),
      notes: Joi.string().max(500).optional()
    })
  ).min(1).required()
});

export const updateOrderSchema = Joi.object({
  status: Joi.string().valid('PENDING', 'APPROVED', 'ORDERED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED').optional(),
  notes: Joi.string().max(1000).optional(),
  expectedDate: Joi.date().iso().optional(),
  orderLines: Joi.array().items(
    Joi.object({
      productId: Joi.string().uuid().required(),
      quantity: Joi.number().integer().positive().required(),
      unitPrice: Joi.number().positive().required(),
      notes: Joi.string().max(500).optional()
    })
  ).optional()
});

export const createDeliverySchema = Joi.object({
  orderId: Joi.string().uuid().optional(),
  supplierId: Joi.string().uuid().required(),
  locationId: Joi.string().uuid().required(),
  notes: Joi.string().max(1000).optional(),
  deliveryLines: Joi.array().items(
    Joi.object({
      productId: Joi.string().uuid().required(),
      quantity: Joi.number().integer().positive().required(),
      unitPrice: Joi.number().positive().required(),
      notes: Joi.string().max(500).optional()
    })
  ).min(1).required()
});

export const createInvoiceSchema = Joi.object({
  supplierId: Joi.string().uuid().required(),
  deliveryId: Joi.string().uuid().optional(),
  locationId: Joi.string().uuid().required(),
  totalAmount: Joi.number().positive().required(),
  dueDate: Joi.date().iso().optional(),
  notes: Joi.string().max(1000).optional()
});

export const createPriceChangeSchema = Joi.object({
  supplierId: Joi.string().uuid().required(),
  productId: Joi.string().uuid().required(),
  newPrice: Joi.number().positive().required(),
  changeType: Joi.string().valid('INCREASE', 'DECREASE', 'TEMPORARY', 'PERMANENT').required(),
  effectiveDate: Joi.date().iso().required(),
  reason: Joi.string().max(500).optional()
});

// Cost Analysis Validation Schemas

export const calculateRecipeCostSchema = Joi.object({
  locationId: Joi.string().uuid().optional(),
  useLocationSpecificPrices: Joi.boolean().optional(),
  preferredSupplierId: Joi.string().uuid().optional(),
  fallbackToAnySupplier: Joi.boolean().optional(),
});

export const recalculateAllCostsSchema = Joi.object({
  locationId: Joi.string().uuid().optional(),
  useLocationSpecificPrices: Joi.boolean().optional(),
  preferredSupplierId: Joi.string().uuid().optional(),
  fallbackToAnySupplier: Joi.boolean().optional(),
});

export const getCostTrendSchema = Joi.object({
  locationId: Joi.string().uuid().optional(),
  days: Joi.number().integer().min(1).max(365).optional(),
});

export const updateSupplierPriceSchema = Joi.object({
  price: Joi.number().positive().required(),
  unit: Joi.string().min(1).max(50).required(),
  effectiveDate: Joi.date().iso().required(),
  reason: Joi.string().max(500).optional(),
});

export const getPriceComparisonSchema = Joi.object({
  locationId: Joi.string().uuid().optional(),
});

export const getPriceTrendSchema = Joi.object({
  days: Joi.number().integer().min(1).max(365).optional(),
});

export const getSupplierPriceChangesSchema = Joi.object({
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
});

export const getUploadStatusSchema = Joi.object({
  type: Joi.string().valid('sales', 'stock').required(),
});

export const getUploadTemplateSchema = Joi.object({});

export const analyzeRecipeProfitabilitySchema = Joi.object({
  locationId: Joi.string().uuid().optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),
});

export const compareRecipeProfitabilitySchema = Joi.object({
  locationId: Joi.string().uuid().optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),
});

export const analyzeLocationProfitabilitySchema = Joi.object({
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).optional(),
});

export const reconcileStockSchema = Joi.object({
  reconciliationDate: Joi.date().iso().optional(),
});

export const generateReconciliationReportSchema = Joi.object({
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
});

export const getReconciliationHistorySchema = Joi.object({
  days: Joi.number().integer().min(1).max(365).optional(),
});

export const exportReconciliationSchema = Joi.object({});

export const generateDailyCostReportSchema = Joi.object({
  date: Joi.date().iso().required(),
  locationId: Joi.string().uuid().optional(),
  format: Joi.string().valid('PDF', 'EXCEL', 'CSV').optional(),
  includeCharts: Joi.boolean().optional(),
  includeDetails: Joi.boolean().optional(),
});

export const generateWeeklyCostReportSchema = Joi.object({
  weekStartDate: Joi.date().iso().required(),
  locationId: Joi.string().uuid().optional(),
  format: Joi.string().valid('PDF', 'EXCEL', 'CSV').optional(),
  includeCharts: Joi.boolean().optional(),
  includeDetails: Joi.boolean().optional(),
});

export const generateMonthlyCostReportSchema = Joi.object({
  year: Joi.number().integer().min(2000).max(2100).required(),
  month: Joi.number().integer().min(1).max(12).required(),
  locationId: Joi.string().uuid().optional(),
  format: Joi.string().valid('PDF', 'EXCEL', 'CSV').optional(),
  includeCharts: Joi.boolean().optional(),
  includeDetails: Joi.boolean().optional(),
});

export const generateProfitabilityReportSchema = Joi.object({
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
  locationId: Joi.string().uuid().optional(),
  format: Joi.string().valid('PDF', 'EXCEL', 'CSV').optional(),
  includeCharts: Joi.boolean().optional(),
  includeDetails: Joi.boolean().optional(),
});

export const getReportSchema = Joi.object({});

export const downloadReportSchema = Joi.object({});
