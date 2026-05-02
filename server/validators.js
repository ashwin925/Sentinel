import { z } from 'zod';

export const adjustmentSchema = z.object({
  skuId: z.string().min(1),
  quantity: z.coerce.number().int(),
  reason: z.string().min(3).max(160)
});

export const inventorySchema = z.object({
  tenantId: z.string().min(1),
  sku: z.string().min(3).max(40),
  name: z.string().min(2).max(120),
  category: z.string().min(2).max(60),
  facilityId: z.string().min(1),
  onHand: z.coerce.number().int().nonnegative(),
  reserved: z.coerce.number().int().nonnegative().default(0),
  reorderPoint: z.coerce.number().int().nonnegative(),
  targetStock: z.coerce.number().int().positive(),
  unitCost: z.coerce.number().positive(),
  leadTimeDays: z.coerce.number().int().positive()
});

export const shipmentSchema = z.object({
  tenantId: z.string().min(1),
  skuId: z.string().min(1),
  supplierId: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  eta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  lane: z.string().min(3).max(120),
  status: z.enum(['Scheduled', 'In Transit', 'Delayed', 'Delivered']),
  riskScore: z.coerce.number().int().min(0).max(100)
});

export const orderSchema = z.object({
  tenantId: z.string().min(1),
  channel: z.string().min(2).max(80),
  skuId: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']),
  promisedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
});

export const supplierSchema = z.object({
  tenantId: z.string().min(1),
  name: z.string().min(2).max(120),
  reliability: z.coerce.number().int().min(1).max(100),
  avgLeadTimeDays: z.coerce.number().int().positive(),
  risk: z.enum(['Low', 'Medium', 'High']),
  country: z.string().min(2).max(80),
  category: z.string().min(2).max(60)
});

export const statusSchema = z.object({
  status: z.enum(['Scheduled', 'In Transit', 'Delayed', 'Delivered'])
});

export const orderStatusSchema = z.object({
  status: z.enum(['Allocated', 'Partial', 'At Risk', 'Fulfilled', 'Cancelled'])
});

export const tenantSchema = z.object({
  tenantId: z.string().min(1)
});
