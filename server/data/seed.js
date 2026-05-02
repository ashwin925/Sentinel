export const seedData = {
  tenants: [
    { id: 'northstar', name: 'Northstar Retail', region: 'North America', plan: 'Enterprise' },
    { id: 'aurora', name: 'Aurora Health Supply', region: 'Europe', plan: 'Scale' },
    { id: 'kavya', name: 'Kavya Foods', region: 'Asia Pacific', plan: 'Enterprise' }
  ],
  facilities: [
    { id: 'fac-nyc', tenantId: 'northstar', name: 'Newark DC', type: 'Distribution Center', city: 'Newark', status: 'Operational' },
    { id: 'fac-aus', tenantId: 'northstar', name: 'Austin Fulfillment', type: 'Fulfillment Hub', city: 'Austin', status: 'Operational' },
    { id: 'fac-lax', tenantId: 'northstar', name: 'Los Angeles Crossdock', type: 'Crossdock', city: 'Los Angeles', status: 'Operational' },
    { id: 'fac-ber', tenantId: 'aurora', name: 'Berlin Medical Cold Chain', type: 'Cold Storage', city: 'Berlin', status: 'At Risk' },
    { id: 'fac-ams', tenantId: 'aurora', name: 'Amsterdam Clinical Buffer', type: 'Distribution Center', city: 'Amsterdam', status: 'Operational' },
    { id: 'fac-che', tenantId: 'kavya', name: 'Chennai Packaging', type: 'Manufacturing', city: 'Chennai', status: 'Operational' },
    { id: 'fac-blr', tenantId: 'kavya', name: 'Bengaluru Urban Hub', type: 'Fulfillment Hub', city: 'Bengaluru', status: 'Operational' }
  ],
  inventory: [
    { id: 'sku-1001', tenantId: 'northstar', sku: 'NS-DRN-240', name: 'Drone Battery Pack', category: 'Electronics', facilityId: 'fac-nyc', onHand: 1480, reserved: 370, reorderPoint: 900, targetStock: 2200, unitCost: 84, leadTimeDays: 9 },
    { id: 'sku-1002', tenantId: 'northstar', sku: 'NS-CAM-9X', name: 'Smart Security Camera', category: 'Electronics', facilityId: 'fac-aus', onHand: 720, reserved: 510, reorderPoint: 680, targetStock: 1800, unitCost: 112, leadTimeDays: 14 },
    { id: 'sku-1003', tenantId: 'northstar', sku: 'NS-HUB-PRO', name: 'Home Automation Hub Pro', category: 'IoT', facilityId: 'fac-lax', onHand: 310, reserved: 260, reorderPoint: 500, targetStock: 1600, unitCost: 54, leadTimeDays: 12 },
    { id: 'sku-1004', tenantId: 'northstar', sku: 'NS-SEN-4K', name: '4K Motion Sensor Kit', category: 'Electronics', facilityId: 'fac-nyc', onHand: 2360, reserved: 420, reorderPoint: 1100, targetStock: 3000, unitCost: 29, leadTimeDays: 7 },
    { id: 'sku-2001', tenantId: 'aurora', sku: 'AH-IV-500', name: 'IV Infusion Set', category: 'Medical', facilityId: 'fac-ber', onHand: 1920, reserved: 1540, reorderPoint: 1600, targetStock: 4300, unitCost: 7, leadTimeDays: 17 },
    { id: 'sku-2002', tenantId: 'aurora', sku: 'AH-GLO-N95', name: 'N95 Clinical Mask', category: 'Medical', facilityId: 'fac-ber', onHand: 3100, reserved: 790, reorderPoint: 2100, targetStock: 7000, unitCost: 2, leadTimeDays: 11 },
    { id: 'sku-2003', tenantId: 'aurora', sku: 'AH-CRT-2C', name: '2C Vaccine Carrier', category: 'Cold Chain', facilityId: 'fac-ams', onHand: 420, reserved: 180, reorderPoint: 360, targetStock: 1200, unitCost: 38, leadTimeDays: 21 },
    { id: 'sku-2004', tenantId: 'aurora', sku: 'AH-PPE-XL', name: 'Surgical Gown XL', category: 'Medical', facilityId: 'fac-ams', onHand: 840, reserved: 700, reorderPoint: 900, targetStock: 3100, unitCost: 11, leadTimeDays: 13 },
    { id: 'sku-3001', tenantId: 'kavya', sku: 'KF-MIL-20', name: 'Millet Breakfast Mix', category: 'Grocery', facilityId: 'fac-che', onHand: 860, reserved: 220, reorderPoint: 1000, targetStock: 2600, unitCost: 4, leadTimeDays: 8 },
    { id: 'sku-3002', tenantId: 'kavya', sku: 'KF-SPC-12', name: 'Regional Spice Kit', category: 'Grocery', facilityId: 'fac-che', onHand: 1560, reserved: 310, reorderPoint: 900, targetStock: 2800, unitCost: 6, leadTimeDays: 6 },
    { id: 'sku-3003', tenantId: 'kavya', sku: 'KF-GHE-01', name: 'A2 Ghee Jar', category: 'Grocery', facilityId: 'fac-blr', onHand: 540, reserved: 410, reorderPoint: 650, targetStock: 1700, unitCost: 9, leadTimeDays: 5 },
    { id: 'sku-3004', tenantId: 'kavya', sku: 'KF-RTE-08', name: 'Ready Meal Variety Pack', category: 'Grocery', facilityId: 'fac-blr', onHand: 2400, reserved: 620, reorderPoint: 1300, targetStock: 3600, unitCost: 5, leadTimeDays: 4 }
  ],
  suppliers: [
    { id: 'sup-1', tenantId: 'northstar', name: 'Vector Components', reliability: 94, avgLeadTimeDays: 10, risk: 'Low', country: 'United States', category: 'Electronics' },
    { id: 'sup-2', tenantId: 'northstar', name: 'Omni Optics', reliability: 86, avgLeadTimeDays: 15, risk: 'Medium', country: 'China', category: 'Electronics' },
    { id: 'sup-5', tenantId: 'northstar', name: 'Pacific Smartworks', reliability: 78, avgLeadTimeDays: 18, risk: 'High', country: 'Vietnam', category: 'IoT' },
    { id: 'sup-3', tenantId: 'aurora', name: 'MediCore GmbH', reliability: 91, avgLeadTimeDays: 14, risk: 'Medium', country: 'Germany', category: 'Medical' },
    { id: 'sup-6', tenantId: 'aurora', name: 'Nordic Sterile Systems', reliability: 96, avgLeadTimeDays: 12, risk: 'Low', country: 'Denmark', category: 'Medical' },
    { id: 'sup-4', tenantId: 'kavya', name: 'Harvest Collective', reliability: 88, avgLeadTimeDays: 7, risk: 'Low', country: 'India', category: 'Grocery' },
    { id: 'sup-7', tenantId: 'kavya', name: 'Dakshin Foods Co-op', reliability: 82, avgLeadTimeDays: 6, risk: 'Medium', country: 'India', category: 'Grocery' }
  ],
  shipments: [
    { id: 'ship-9001', tenantId: 'northstar', skuId: 'sku-1002', supplierId: 'sup-2', quantity: 900, eta: '2026-05-06', status: 'In Transit', lane: 'Shenzhen -> Austin', riskScore: 36 },
    { id: 'ship-9004', tenantId: 'northstar', skuId: 'sku-1003', supplierId: 'sup-5', quantity: 1200, eta: '2026-05-12', status: 'Delayed', lane: 'Da Nang -> Los Angeles', riskScore: 69 },
    { id: 'ship-9002', tenantId: 'aurora', skuId: 'sku-2001', supplierId: 'sup-3', quantity: 2600, eta: '2026-05-09', status: 'Delayed', lane: 'Hamburg -> Berlin', riskScore: 72 },
    { id: 'ship-9005', tenantId: 'aurora', skuId: 'sku-2003', supplierId: 'sup-6', quantity: 900, eta: '2026-05-14', status: 'Scheduled', lane: 'Copenhagen -> Amsterdam', riskScore: 18 },
    { id: 'ship-9003', tenantId: 'kavya', skuId: 'sku-3001', supplierId: 'sup-4', quantity: 1800, eta: '2026-05-04', status: 'Scheduled', lane: 'Coimbatore -> Chennai', riskScore: 28 },
    { id: 'ship-9006', tenantId: 'kavya', skuId: 'sku-3003', supplierId: 'sup-7', quantity: 1100, eta: '2026-05-05', status: 'In Transit', lane: 'Mysuru -> Bengaluru', riskScore: 22 }
  ],
  orders: [
    { id: 'ord-7401', tenantId: 'northstar', channel: 'Marketplace', skuId: 'sku-1001', quantity: 320, priority: 'High', status: 'Allocated', promisedDate: '2026-05-03' },
    { id: 'ord-7402', tenantId: 'northstar', channel: 'Wholesale', skuId: 'sku-1002', quantity: 620, priority: 'Critical', status: 'Partial', promisedDate: '2026-05-05' },
    { id: 'ord-7403', tenantId: 'northstar', channel: 'Store Replenishment', skuId: 'sku-1003', quantity: 430, priority: 'High', status: 'At Risk', promisedDate: '2026-05-06' },
    { id: 'ord-8101', tenantId: 'aurora', channel: 'Hospital Network', skuId: 'sku-2001', quantity: 1550, priority: 'Critical', status: 'At Risk', promisedDate: '2026-05-04' },
    { id: 'ord-8102', tenantId: 'aurora', channel: 'Clinic Direct', skuId: 'sku-2004', quantity: 760, priority: 'High', status: 'Partial', promisedDate: '2026-05-06' },
    { id: 'ord-9101', tenantId: 'kavya', channel: 'Retail Chain', skuId: 'sku-3002', quantity: 740, priority: 'Medium', status: 'Allocated', promisedDate: '2026-05-07' },
    { id: 'ord-9102', tenantId: 'kavya', channel: 'Quick Commerce', skuId: 'sku-3003', quantity: 390, priority: 'Critical', status: 'Allocated', promisedDate: '2026-05-03' }
  ],
  events: []
};
