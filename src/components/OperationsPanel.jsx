import { useEffect, useState } from 'react';
import { AlertCircle, Plus, Save, Truck } from 'lucide-react';
import { api } from '../api';

const emptyToast = { type: '', message: '' };

export function OperationsPanel({ tenantId, inventory, suppliers, onChanged }) {
  const [active, setActive] = useState('order');
  const [toast, setToast] = useState(emptyToast);
  const [saving, setSaving] = useState(false);
  const firstSku = inventory[0]?.id || '';
  const firstSupplier = suppliers[0]?.id || '';
  const [order, setOrder] = useState({ channel: 'Marketplace', skuId: firstSku, quantity: 100, priority: 'High', promisedDate: '2026-05-08' });
  const [adjustment, setAdjustment] = useState({ skuId: firstSku, quantity: 50, reason: 'Cycle count reconciliation' });
  const [shipment, setShipment] = useState({ skuId: firstSku, supplierId: firstSupplier, quantity: 500, eta: '2026-05-10', lane: 'Supplier -> Hub', status: 'Scheduled', riskScore: 25 });

  useEffect(() => {
    const validSku = (skuId) => inventory.some((item) => item.id === skuId);
    const validSupplier = (supplierId) => suppliers.some((supplier) => supplier.id === supplierId);
    setOrder((value) => ({ ...value, skuId: validSku(value.skuId) ? value.skuId : firstSku }));
    setAdjustment((value) => ({ ...value, skuId: validSku(value.skuId) ? value.skuId : firstSku }));
    setShipment((value) => ({
      ...value,
      skuId: validSku(value.skuId) ? value.skuId : firstSku,
      supplierId: validSupplier(value.supplierId) ? value.supplierId : firstSupplier
    }));
  }, [firstSku, firstSupplier, inventory, suppliers]);

  const submit = async (handler) => {
    setSaving(true);
    setToast(emptyToast);
    try {
      await handler();
      setToast({ type: 'success', message: 'Operation committed and control tower refreshed.' });
      await onChanged();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Operation failed' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-bold">Operational actions</h2>
          <p className="text-sm text-slate-500">Create demand, receive supply, or correct stock.</p>
        </div>
        <Truck className="text-slate-400" size={22} />
      </div>
      <div className="mt-4 grid grid-cols-3 rounded-lg bg-slate-100 p-1 text-sm font-semibold">
        {[
          ['order', 'Order'],
          ['shipment', 'Shipment'],
          ['adjust', 'Adjust']
        ].map(([id, label]) => (
          <button key={id} onClick={() => setActive(id)} className={`rounded-md px-3 py-2 ${active === id ? 'bg-white shadow-sm' : 'text-slate-500'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {active === 'order' && (
          <>
            <Input label="Channel" value={order.channel} onChange={(value) => setOrder({ ...order, channel: value })} />
            <SkuSelect inventory={inventory} value={order.skuId} onChange={(value) => setOrder({ ...order, skuId: value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Quantity" type="number" value={order.quantity} onChange={(value) => setOrder({ ...order, quantity: Number(value) })} />
              <Select label="Priority" value={order.priority} onChange={(value) => setOrder({ ...order, priority: value })} options={['Low', 'Medium', 'High', 'Critical']} />
            </div>
            <Input label="Promised date" type="date" value={order.promisedDate} onChange={(value) => setOrder({ ...order, promisedDate: value })} />
            <ActionButton disabled={saving} icon={Plus} label="Create order" onClick={() => submit(() => api.createOrder({ tenantId, ...order }))} />
          </>
        )}

        {active === 'shipment' && (
          <>
            <SkuSelect inventory={inventory} value={shipment.skuId} onChange={(value) => setShipment({ ...shipment, skuId: value })} />
            <Select label="Supplier" value={shipment.supplierId} onChange={(value) => setShipment({ ...shipment, supplierId: value })} options={suppliers.map((supplier) => [supplier.id, supplier.name])} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Quantity" type="number" value={shipment.quantity} onChange={(value) => setShipment({ ...shipment, quantity: Number(value) })} />
              <Input label="ETA" type="date" value={shipment.eta} onChange={(value) => setShipment({ ...shipment, eta: value })} />
            </div>
            <Input label="Lane" value={shipment.lane} onChange={(value) => setShipment({ ...shipment, lane: value })} />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Status" value={shipment.status} onChange={(value) => setShipment({ ...shipment, status: value })} options={['Scheduled', 'In Transit', 'Delayed', 'Delivered']} />
              <Input label="Risk score" type="number" value={shipment.riskScore} onChange={(value) => setShipment({ ...shipment, riskScore: Number(value) })} />
            </div>
            <ActionButton disabled={saving} icon={Truck} label="Create shipment" onClick={() => submit(() => api.createShipment({ tenantId, ...shipment }))} />
          </>
        )}

        {active === 'adjust' && (
          <>
            <SkuSelect inventory={inventory} value={adjustment.skuId} onChange={(value) => setAdjustment({ ...adjustment, skuId: value })} />
            <Input label="Adjustment quantity" type="number" value={adjustment.quantity} onChange={(value) => setAdjustment({ ...adjustment, quantity: Number(value) })} />
            <Input label="Reason" value={adjustment.reason} onChange={(value) => setAdjustment({ ...adjustment, reason: value })} />
            <ActionButton disabled={saving} icon={Save} label="Commit adjustment" onClick={() => submit(() => api.adjustInventory(adjustment))} />
          </>
        )}
      </div>

      {toast.message && (
        <div className={`mt-4 flex gap-2 rounded-lg p-3 text-sm ${toast.type === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
          <AlertCircle size={18} />
          <span>{toast.message}</span>
        </div>
      )}
    </section>
  );
}

function Input({ label, value, onChange, type = 'text' }) {
  return (
    <label className="block text-sm font-medium text-slate-600">
      {label}
      <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-950 outline-none focus:border-slate-500" type={type} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <label className="block text-sm font-medium text-slate-600">
      {label}
      <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-950 outline-none focus:border-slate-500" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => {
          const id = Array.isArray(option) ? option[0] : option;
          const labelText = Array.isArray(option) ? option[1] : option;
          return <option key={id} value={id}>{labelText}</option>;
        })}
      </select>
    </label>
  );
}

function SkuSelect({ inventory, value, onChange }) {
  return <Select label="SKU" value={value} onChange={onChange} options={inventory.map((item) => [item.id, `${item.sku} - ${item.name}`])} />;
}

function ActionButton({ icon: Icon, label, disabled, onClick }) {
  return (
    <button disabled={disabled} onClick={onClick} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
      <Icon size={17} />
      {disabled ? 'Working...' : label}
    </button>
  );
}
