import express from 'express';
import {
  adjustmentSchema,
  inventorySchema,
  orderSchema,
  orderStatusSchema,
  shipmentSchema,
  statusSchema,
  supplierSchema,
  tenantSchema
} from './validators.js';

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const today = new Date('2026-05-02T00:00:00.000Z');

const availability = (item) => item.onHand - item.reserved;

const statusForItem = (item) => {
  const available = availability(item);
  if (available < 0 || item.onHand <= item.reorderPoint * 0.55) return 'Critical';
  if (item.onHand <= item.reorderPoint) return 'Reorder';
  return 'Healthy';
};

const notFound = (res, message = 'Resource not found') => res.status(404).json({ error: message });

export function createRouter(store) {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'sentinel-api', timestamp: new Date().toISOString() });
  });

  router.get('/tenants', (_req, res) => {
    res.json(store.data.tenants);
  });

  router.get('/overview/:tenantId', (req, res) => {
    const { tenantId } = req.params;
    const inventory = getInventory(store, tenantId);
    const shipments = getShipments(store, tenantId);
    const orders = getOrders(store, tenantId);
    const suppliers = store.list('suppliers', tenantId);
    const facilities = store.list('facilities', tenantId);
    const events = store.list('events', tenantId).slice(0, 24);
    const recommendations = buildRecommendations(store, tenantId);

    const totalValue = inventory.reduce((sum, item) => sum + item.inventoryValue, 0);
    const stockoutRisk = inventory.filter((item) => ['Critical', 'Reorder'].includes(item.status)).length;
    const activeOrders = orders.filter((order) => !['Fulfilled', 'Cancelled'].includes(order.status));
    const fillRate = activeOrders.length
      ? Math.round((activeOrders.filter((order) => order.status === 'Allocated').length / activeOrders.length) * 100)
      : 100;
    const delayedShipments = shipments.filter((shipment) => shipment.status === 'Delayed').length;
    const supplierReliability = suppliers.length
      ? Math.round(suppliers.reduce((sum, supplier) => sum + supplier.reliability, 0) / suppliers.length)
      : 0;
    const inboundUnits = shipments
      .filter((shipment) => shipment.status !== 'Delivered')
      .reduce((sum, shipment) => sum + shipment.quantity, 0);
    const openDemand = activeOrders.reduce((sum, order) => sum + order.quantity, 0);

    res.json({
      metrics: { totalValue, stockoutRisk, fillRate, delayedShipments, supplierReliability, inboundUnits, openDemand },
      inventory,
      shipments,
      orders,
      suppliers,
      facilities,
      events,
      recommendations,
      demand: buildDemandSeries(inventory, orders, shipments),
      network: buildNetwork(store, tenantId),
      mix: buildCategoryMix(inventory)
    });
  });

  router.get('/inventory', (req, res) => {
    res.json(getInventory(store, req.query.tenantId));
  });

  router.post('/inventory', asyncRoute(async (req, res) => {
    const payload = inventorySchema.parse(req.body);
    if (!store.get('facilities', payload.facilityId)) return notFound(res, 'Facility was not found');
    const duplicate = store.list('inventory', payload.tenantId).find((item) => item.sku.toLowerCase() === payload.sku.toLowerCase());
    if (duplicate) return res.status(409).json({ error: 'SKU already exists for this tenant' });
    if (payload.reserved > payload.onHand) return res.status(409).json({ error: 'Reserved inventory cannot exceed on-hand inventory' });

    const item = await store.insert('inventory', payload);
    await store.appendEvent(payload.tenantId, 'SKU created', `${payload.sku} is now tracked at ${store.get('facilities', payload.facilityId).name}.`, 'info');
    res.status(201).json(enrichInventory(store, item));
  }));

  router.patch('/inventory/:id', asyncRoute(async (req, res) => {
    const current = store.get('inventory', req.params.id);
    if (!current) return notFound(res, 'SKU was not found');
    const payload = inventorySchema.partial().parse(req.body);
    const next = { ...current, ...payload };
    if (payload.facilityId && !store.get('facilities', payload.facilityId)) return notFound(res, 'Facility was not found');
    if (next.reserved > next.onHand) return res.status(409).json({ error: 'Reserved inventory cannot exceed on-hand inventory' });
    const item = await store.patch('inventory', current.id, payload);
    await store.appendEvent(current.tenantId, 'SKU updated', `${item.sku} master data changed.`, 'info');
    res.json(enrichInventory(store, item));
  }));

  router.post('/inventory/adjust', asyncRoute(async (req, res) => {
    const payload = adjustmentSchema.parse(req.body);
    const item = store.get('inventory', payload.skuId);
    if (!item) return notFound(res, 'SKU was not found');

    const nextOnHand = item.onHand + payload.quantity;
    if (nextOnHand < item.reserved) {
      return res.status(409).json({ error: 'Adjustment would put on-hand below reserved inventory' });
    }

    await store.patch('inventory', item.id, { onHand: nextOnHand });
    const direction = payload.quantity >= 0 ? 'added to' : 'removed from';
    await store.appendEvent(
      item.tenantId,
      'Inventory adjusted',
      `${Math.abs(payload.quantity)} units ${direction} ${item.sku}. Reason: ${payload.reason}`,
      Math.abs(payload.quantity) > item.reorderPoint * 0.25 ? 'warning' : 'info'
    );
    res.json(enrichInventory(store, store.get('inventory', item.id)));
  }));

  router.post('/shipments', asyncRoute(async (req, res) => {
    const payload = shipmentSchema.parse(req.body);
    const item = store.get('inventory', payload.skuId);
    if (!item) return notFound(res, 'SKU was not found');
    const supplier = store.get('suppliers', payload.supplierId);
    if (!supplier) return notFound(res, 'Supplier was not found');
    if (item.tenantId !== payload.tenantId || supplier.tenantId !== payload.tenantId) {
      return res.status(409).json({ error: 'Shipment must use records from the selected tenant' });
    }
    const shipment = await store.insert('shipments', payload);
    await store.appendEvent(payload.tenantId, 'Shipment created', `${payload.quantity} units of ${item.sku} moving on ${payload.lane}.`, payload.riskScore > 65 ? 'warning' : 'info');
    res.status(201).json(enrichShipment(store, shipment));
  }));

  router.patch('/shipments/:id/status', asyncRoute(async (req, res) => {
    const { status } = statusSchema.parse(req.body);
    const current = store.get('shipments', req.params.id);
    if (!current) return notFound(res, 'Shipment was not found');
    if (current.status === 'Delivered' && status === 'Delivered') return res.json(enrichShipment(store, current));

    const updates = { status };
    if (status === 'Delivered' && current.status !== 'Delivered') {
      const sku = store.get('inventory', current.skuId);
      await store.patch('inventory', sku.id, { onHand: sku.onHand + current.quantity });
      updates.receivedAt = new Date().toISOString();
    }
    const shipment = await store.patch('shipments', req.params.id, updates);
    await store.appendEvent(shipment.tenantId, 'Shipment status changed', `${shipment.id} is now ${status}.`, status === 'Delayed' ? 'critical' : 'info');
    res.json(enrichShipment(store, shipment));
  }));

  router.post('/orders', asyncRoute(async (req, res) => {
    const payload = orderSchema.parse(req.body);
    const item = store.get('inventory', payload.skuId);
    if (!item) return notFound(res, 'SKU was not found');
    if (item.tenantId !== payload.tenantId) return res.status(409).json({ error: 'Order SKU does not belong to selected tenant' });
    const { status, reservedDelta } = allocationDecision(item, payload.quantity);
    if (reservedDelta > 0) await store.patch('inventory', item.id, { reserved: item.reserved + reservedDelta });
    const order = await store.insert('orders', { ...payload, status, allocatedQuantity: reservedDelta });
    await store.appendEvent(payload.tenantId, 'Order received', `${payload.channel} order for ${payload.quantity} ${item.sku}: ${status}.`, status === 'Allocated' ? 'info' : 'warning');
    res.status(201).json(enrichOrder(store, order));
  }));

  router.patch('/orders/:id/status', asyncRoute(async (req, res) => {
    const { status } = orderStatusSchema.parse(req.body);
    const order = store.get('orders', req.params.id);
    if (!order) return notFound(res, 'Order was not found');
    const sku = store.get('inventory', order.skuId);
    const allocatedQuantity = order.allocatedQuantity ?? (order.status === 'Allocated' ? order.quantity : 0);

    if (status === 'Allocated') {
      const needed = order.quantity - allocatedQuantity;
      if (needed > availability(sku)) return res.status(409).json({ error: 'Not enough available inventory to allocate this order' });
      await store.patch('inventory', sku.id, { reserved: sku.reserved + needed });
      const updated = await store.patch('orders', order.id, { status, allocatedQuantity: order.quantity });
      await store.appendEvent(order.tenantId, 'Order allocated', `${order.id} reserved ${order.quantity} units of ${sku.sku}.`, 'info');
      return res.json(enrichOrder(store, updated));
    }

    if (status === 'Fulfilled') {
      if (allocatedQuantity < order.quantity) return res.status(409).json({ error: 'Order must be fully allocated before fulfillment' });
      await store.patch('inventory', sku.id, { onHand: sku.onHand - order.quantity, reserved: sku.reserved - order.quantity });
      const updated = await store.patch('orders', order.id, { status, fulfilledAt: new Date().toISOString() });
      await store.appendEvent(order.tenantId, 'Order fulfilled', `${order.id} shipped ${order.quantity} units of ${sku.sku}.`, 'info');
      return res.json(enrichOrder(store, updated));
    }

    if (status === 'Cancelled') {
      await store.patch('inventory', sku.id, { reserved: Math.max(0, sku.reserved - allocatedQuantity) });
      const updated = await store.patch('orders', order.id, { status, allocatedQuantity: 0, cancelledAt: new Date().toISOString() });
      await store.appendEvent(order.tenantId, 'Order cancelled', `${order.id} released ${allocatedQuantity} reserved units.`, 'warning');
      return res.json(enrichOrder(store, updated));
    }

    const updated = await store.patch('orders', order.id, { status });
    await store.appendEvent(order.tenantId, 'Order status changed', `${order.id} is now ${status}.`, status === 'At Risk' ? 'critical' : 'warning');
    res.json(enrichOrder(store, updated));
  }));

  router.post('/suppliers', asyncRoute(async (req, res) => {
    const payload = supplierSchema.parse(req.body);
    const supplier = await store.insert('suppliers', payload);
    await store.appendEvent(payload.tenantId, 'Supplier onboarded', `${payload.name} added with ${payload.reliability}% reliability.`, payload.risk === 'High' ? 'warning' : 'info');
    res.status(201).json(supplier);
  }));

  router.patch('/suppliers/:id', asyncRoute(async (req, res) => {
    const current = store.get('suppliers', req.params.id);
    if (!current) return notFound(res, 'Supplier was not found');
    const updates = supplierSchema.partial().parse(req.body);
    const supplier = await store.patch('suppliers', current.id, updates);
    await store.appendEvent(current.tenantId, 'Supplier updated', `${supplier.name} risk profile changed.`, supplier.risk === 'High' ? 'critical' : 'info');
    res.json(supplier);
  }));

  router.patch('/facilities/:id/status', asyncRoute(async (req, res) => {
    const facility = store.get('facilities', req.params.id);
    if (!facility) return notFound(res, 'Facility was not found');
    const status = req.body?.status;
    if (!['Operational', 'At Risk', 'Paused'].includes(status)) return res.status(400).json({ error: 'Invalid facility status' });
    const updated = await store.patch('facilities', facility.id, { status });
    await store.appendEvent(facility.tenantId, 'Facility status changed', `${facility.name} is now ${status}.`, status === 'Operational' ? 'info' : 'warning');
    res.json(updated);
  }));

  router.post('/orchestrate/replenishment', asyncRoute(async (req, res) => {
    const { tenantId } = tenantSchema.parse(req.body);
    const recommendations = buildRecommendations(store, tenantId);
    const actions = [];
    for (const recommendation of recommendations.slice(0, 5)) {
      const item = store.get('inventory', recommendation.skuId);
      const supplier = bestSupplier(store, tenantId, item.category);
      if (!supplier) continue;
      const shipment = await store.insert('shipments', {
        tenantId,
        skuId: item.id,
        supplierId: supplier.id,
        quantity: recommendation.replenishQuantity,
        eta: etaFromLeadTime(supplier.avgLeadTimeDays),
        status: 'Scheduled',
        lane: `${supplier.country} -> ${store.get('facilities', item.facilityId)?.city || 'Facility'}`,
        riskScore: Math.max(10, 100 - supplier.reliability)
      });
      actions.push(enrichShipment(store, shipment));
    }
    await store.appendEvent(tenantId, 'Replenishment optimizer ran', `${actions.length} inbound shipment${actions.length === 1 ? '' : 's'} created from current stock signals.`, actions.length ? 'info' : 'warning');
    res.status(201).json({ actions, recommendations: buildRecommendations(store, tenantId) });
  }));

  router.post('/simulate/demand', asyncRoute(async (req, res) => {
    const { tenantId } = tenantSchema.parse(req.body);
    const inventory = getInventory(store, tenantId).sort((a, b) => a.available - b.available);
    const targets = inventory.slice(0, 3);
    const created = [];
    for (const item of targets) {
      const quantity = Math.max(80, Math.round(item.targetStock * 0.18));
      const { status, reservedDelta } = allocationDecision(item, quantity);
      const raw = store.get('inventory', item.id);
      if (reservedDelta > 0) await store.patch('inventory', raw.id, { reserved: raw.reserved + reservedDelta });
      const order = await store.insert('orders', {
        tenantId,
        channel: 'Demand Simulation',
        skuId: item.id,
        quantity,
        priority: item.status === 'Critical' ? 'Critical' : 'High',
        promisedDate: etaFromLeadTime(3),
        status,
        allocatedQuantity: reservedDelta
      });
      created.push(enrichOrder(store, order));
    }
    await store.appendEvent(tenantId, 'Demand simulation applied', `${created.length} synthetic customer orders were created.`, 'warning');
    res.status(201).json({ orders: created });
  }));

  return router;
}

function getInventory(store, tenantId) {
  return store.list('inventory', tenantId).map((item) => enrichInventory(store, item));
}

function getShipments(store, tenantId) {
  return store.list('shipments', tenantId).map((shipment) => enrichShipment(store, shipment));
}

function getOrders(store, tenantId) {
  return store.list('orders', tenantId).map((order) => enrichOrder(store, order));
}

function enrichInventory(store, item) {
  const facility = store.get('facilities', item.facilityId);
  const inbound = store.data.shipments
    .filter((shipment) => shipment.skuId === item.id && shipment.status !== 'Delivered')
    .reduce((sum, shipment) => sum + shipment.quantity, 0);
  const available = availability(item);
  const targetGap = Math.max(0, item.targetStock - item.onHand - inbound);
  return {
    ...item,
    facilityName: facility?.name || 'Unknown facility',
    city: facility?.city || 'Unknown',
    facilityStatus: facility?.status || 'Unknown',
    available,
    inbound,
    targetGap,
    status: statusForItem(item),
    inventoryValue: item.onHand * item.unitCost,
    sellableDays: Math.max(1, Math.round(available / Math.max(15, item.reorderPoint / 12)))
  };
}

function enrichShipment(store, shipment) {
  const sku = store.get('inventory', shipment.skuId);
  const supplier = store.get('suppliers', shipment.supplierId);
  const etaDate = new Date(`${shipment.eta}T00:00:00.000Z`);
  const daysUntilEta = Math.ceil((etaDate - today) / 86400000);
  const progressMap = { Scheduled: 15, 'In Transit': 58, Delayed: 42, Delivered: 100 };
  return {
    ...shipment,
    sku: sku?.sku || 'Unknown SKU',
    skuName: sku?.name || 'Unknown item',
    supplierName: supplier?.name || 'Unknown supplier',
    supplierReliability: supplier?.reliability || 0,
    daysUntilEta,
    progress: progressMap[shipment.status] || 0
  };
}

function enrichOrder(store, order) {
  const sku = store.get('inventory', order.skuId);
  const allocatedQuantity = order.allocatedQuantity ?? (order.status === 'Allocated' ? order.quantity : 0);
  return {
    ...order,
    sku: sku?.sku || 'Unknown SKU',
    skuName: sku?.name || 'Unknown item',
    allocatedQuantity,
    allocationRate: Math.round((allocatedQuantity / order.quantity) * 100)
  };
}

function allocationDecision(item, quantity) {
  const available = availability(item);
  if (available >= quantity) return { status: 'Allocated', reservedDelta: quantity };
  if (available > 0) return { status: 'Partial', reservedDelta: available };
  return { status: 'At Risk', reservedDelta: 0 };
}

function bestSupplier(store, tenantId, category) {
  const suppliers = store.list('suppliers', tenantId);
  return suppliers
    .filter((supplier) => supplier.category === category || supplier.risk !== 'High')
    .sort((a, b) => b.reliability - a.reliability || a.avgLeadTimeDays - b.avgLeadTimeDays)[0];
}

function etaFromLeadTime(days) {
  const date = new Date(today);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function buildRecommendations(store, tenantId) {
  return getInventory(store, tenantId)
    .filter((item) => item.targetGap > 0 || item.status !== 'Healthy')
    .map((item) => ({
      id: `rec-${item.id}`,
      skuId: item.id,
      sku: item.sku,
      name: item.name,
      facilityName: item.facilityName,
      severity: item.status === 'Critical' ? 'Critical' : item.status === 'Reorder' ? 'Reorder' : 'Watch',
      reason: item.inbound > 0 ? 'Inbound supply exists but still below target' : 'No inbound coverage for target stock gap',
      replenishQuantity: Math.max(item.targetGap, item.reorderPoint),
      projectedDays: item.sellableDays
    }))
    .sort((a, b) => b.replenishQuantity - a.replenishQuantity);
}

function buildDemandSeries(inventory, orders, shipments) {
  const openOrders = orders.filter((order) => !['Fulfilled', 'Cancelled'].includes(order.status));
  const openDemand = openOrders.reduce((sum, order) => sum + order.quantity, 0);
  const inbound = shipments.filter((shipment) => shipment.status !== 'Delivered').reduce((sum, shipment) => sum + shipment.quantity, 0);
  const available = inventory.reduce((sum, item) => sum + Math.max(0, item.available), 0);
  return ['May 02', 'May 03', 'May 04', 'May 05', 'May 06', 'May 07', 'May 08'].map((day, index) => ({
    day,
    demand: Math.round(openDemand * (0.7 + index * 0.055)),
    supply: Math.round((available + inbound * (index / 6)) * (0.62 + index * 0.035))
  }));
}

function buildNetwork(store, tenantId) {
  const facilities = store.list('facilities', tenantId);
  return facilities.map((facility, index) => {
    const inventory = store.list('inventory', tenantId).filter((item) => item.facilityId === facility.id);
    const atRisk = inventory.filter((item) => statusForItem(item) !== 'Healthy').length;
    return {
      ...facility,
      throughput: Math.min(99, 72 + inventory.length * 6 + index * 4),
      exceptions: facility.status === 'At Risk' ? atRisk + 4 : atRisk
    };
  });
}

function buildCategoryMix(inventory) {
  const totals = inventory.reduce((map, item) => {
    map[item.category] = (map[item.category] || 0) + item.inventoryValue;
    return map;
  }, {});
  return Object.entries(totals).map(([category, value]) => ({ category, value }));
}
