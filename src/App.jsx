import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Boxes,
  Bot,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Factory,
  PackagePlus,
  Save,
  Search,
  ShieldAlert,
  Sparkles,
  Truck,
  Wand2
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from './api';
import { InventoryTable } from './components/InventoryTable';
import { MetricCard } from './components/MetricCard';
import { OperationsPanel } from './components/OperationsPanel';
import { Shell } from './components/Shell';
import { StatusPill } from './components/StatusPill';
import { useSentinel } from './hooks/useSentinel';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const number = new Intl.NumberFormat('en-US');

export default function App() {
  const { tenants, tenantId, setTenantId, activeTenant, overview, loading, refreshing, error, reload } = useSentinel();
  const [activeView, setActiveView] = useState('control');
  const alertCount = overview?.events?.filter((event) => ['critical', 'warning'].includes(event.severity)).length || 0;

  return (
    <Shell
      tenants={tenants}
      tenantId={tenantId}
      onTenantChange={setTenantId}
      activeTenant={activeTenant}
      refreshing={refreshing}
      onRefresh={reload}
      activeView={activeView}
      onViewChange={setActiveView}
      alertCount={alertCount}
    >
      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          {error ? <ErrorState key="error" message={error} onRetry={reload} /> : null}
          {!error && loading ? <LoadingState key="loading" /> : null}
          {!error && !loading && overview ? (
            <Workspace key={`${tenantId}-${activeView}`} view={activeView} tenantId={tenantId} overview={overview} onRefresh={reload} />
          ) : null}
        </AnimatePresence>
      </div>
    </Shell>
  );
}

function Workspace({ view, tenantId, overview, onRefresh }) {
  if (view === 'inventory') return <InventoryView tenantId={tenantId} overview={overview} onRefresh={onRefresh} />;
  if (view === 'fulfillment') return <FulfillmentView tenantId={tenantId} overview={overview} onRefresh={onRefresh} />;
  if (view === 'suppliers') return <SuppliersView tenantId={tenantId} overview={overview} onRefresh={onRefresh} />;
  if (view === 'automation') return <AutomationView tenantId={tenantId} overview={overview} onRefresh={onRefresh} />;
  return <ControlTower tenantId={tenantId} overview={overview} onRefresh={onRefresh} />;
}

function ControlTower({ overview, tenantId, onRefresh }) {
  const { metrics, inventory, shipments, orders, suppliers, events, demand, network, recommendations, mix } = overview;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <MetricGrid metrics={metrics} />

      <div className="grid gap-6 xl:grid-cols-[1fr_390px]">
        <div className="space-y-6">
          <ChartPanel demand={demand} mix={mix} />
          <InventoryTable inventory={inventory} onSelect={() => {}} />
        </div>

        <div className="space-y-6">
          <OperationsPanel tenantId={tenantId} inventory={inventory} suppliers={suppliers} onChanged={onRefresh} />
          <RecommendationPanel tenantId={tenantId} recommendations={recommendations} onRefresh={onRefresh} compact />
          <ListPanel title="Inbound shipments" icon={Truck} items={shipments.slice(0, 5)} render={(shipment) => <ShipmentCard shipment={shipment} onRefresh={onRefresh} />} />
          <ListPanel title="Open orders" icon={Boxes} items={orders.filter((order) => !['Fulfilled', 'Cancelled'].includes(order.status)).slice(0, 5)} render={(order) => <OrderCard order={order} onRefresh={onRefresh} />} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ListPanel title="Facility network" icon={Factory} items={network} render={(facility) => <FacilityNetworkItem facility={facility} />} />
        <ListPanel title="Exception stream" icon={AlertTriangle} items={events} render={(event) => <EventItem event={event} />} />
      </div>
    </motion.div>
  );
}

function InventoryView({ tenantId, overview, onRefresh }) {
  const { inventory, facilities } = overview;
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [selected, setSelected] = useState(inventory[0]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [newSku, setNewSku] = useState({
    sku: '',
    name: '',
    category: 'Electronics',
    facilityId: facilities[0]?.id || '',
    onHand: 500,
    reserved: 0,
    reorderPoint: 300,
    targetStock: 1200,
    unitCost: 25,
    leadTimeDays: 10
  });

  const filtered = useMemo(() => inventory.filter((item) => {
    const matchesQuery = [item.sku, item.name, item.category, item.facilityName].join(' ').toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === 'All' || item.status === status;
    return matchesQuery && matchesStatus;
  }), [inventory, query, status]);

  const createSku = () => submit(setSaving, setMessage, async () => {
    await api.createInventory({ tenantId, ...newSku });
    setNewSku({ ...newSku, sku: '', name: '', onHand: 500, reserved: 0 });
    await onRefresh();
  }, 'SKU created and added to live inventory.');

  const saveSelected = () => submit(setSaving, setMessage, async () => {
    await api.updateInventory(selected.id, {
      tenantId,
      sku: selected.sku,
      name: selected.name,
      category: selected.category,
      facilityId: selected.facilityId,
      onHand: selected.onHand,
      reserved: selected.reserved,
      reorderPoint: selected.reorderPoint,
      targetStock: selected.targetStock,
      unitCost: selected.unitCost,
      leadTimeDays: selected.leadTimeDays
    });
    await onRefresh();
  }, 'SKU master data saved.');

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <MetricGrid metrics={overview.metrics} />
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-bold">Inventory workbench</h2>
            <p className="text-sm text-slate-500">Search, create, edit, and rebalance SKU records with API-backed persistence.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <Search size={16} />
              <input className="min-w-52 outline-none" placeholder="Search SKU, facility, category" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <Select value={status} onChange={setStatus} options={['All', 'Healthy', 'Reorder', 'Critical']} />
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_390px]">
        <InventoryTable inventory={filtered} onSelect={setSelected} />
        <div className="space-y-6">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold">Create SKU</h2>
            <div className="mt-4 space-y-3">
              <Input label="SKU code" value={newSku.sku} onChange={(value) => setNewSku({ ...newSku, sku: value })} />
              <Input label="Item name" value={newSku.name} onChange={(value) => setNewSku({ ...newSku, name: value })} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Category" value={newSku.category} onChange={(value) => setNewSku({ ...newSku, category: value })} />
                <Field label="Facility"><Select value={newSku.facilityId} onChange={(value) => setNewSku({ ...newSku, facilityId: value })} options={facilities.map((facility) => [facility.id, facility.name])} /></Field>
              </div>
              <NumberGrid values={newSku} setValues={setNewSku} fields={['onHand', 'reserved', 'reorderPoint', 'targetStock', 'unitCost', 'leadTimeDays']} />
              <ActionButton icon={PackagePlus} label="Add SKU" busy={saving} onClick={createSku} />
            </div>
          </section>

          {selected ? (
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold">Edit selected SKU</h2>
              <p className="mt-1 text-sm text-slate-500">{selected.sku} at {selected.facilityName}</p>
              <div className="mt-4 space-y-3">
                <Input label="Name" value={selected.name} onChange={(value) => setSelected({ ...selected, name: value })} />
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Category" value={selected.category} onChange={(value) => setSelected({ ...selected, category: value })} />
                  <Field label="Facility"><Select value={selected.facilityId} onChange={(value) => setSelected({ ...selected, facilityId: value })} options={facilities.map((facility) => [facility.id, facility.name])} /></Field>
                </div>
                <NumberGrid values={selected} setValues={setSelected} fields={['onHand', 'reserved', 'reorderPoint', 'targetStock', 'unitCost', 'leadTimeDays']} />
                <ActionButton icon={Save} label="Save SKU" busy={saving} onClick={saveSelected} />
              </div>
            </section>
          ) : null}
          {message ? <Toast message={message} /> : null}
        </div>
      </div>
    </motion.div>
  );
}

function FulfillmentView({ tenantId, overview, onRefresh }) {
  const { inventory, suppliers, shipments, orders } = overview;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <MetricGrid metrics={overview.metrics} />
      <div className="grid gap-6 xl:grid-cols-[390px_1fr]">
        <OperationsPanel tenantId={tenantId} inventory={inventory} suppliers={suppliers} onChanged={onRefresh} />
        <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-bold">Order execution queue</h2>
            <p className="text-sm text-slate-500">Allocate, fulfill, or cancel orders and watch reservations update.</p>
          </div>
          <div className="divide-y divide-slate-100">
            {orders.map((order) => <div key={order.id} className="p-5"><OrderCard order={order} onRefresh={onRefresh} showActions /></div>)}
          </div>
        </section>
      </div>
      <ListPanel title="Shipment control" icon={Truck} items={shipments} render={(shipment) => <ShipmentCard shipment={shipment} onRefresh={onRefresh} showActions />} />
    </motion.div>
  );
}

function SuppliersView({ tenantId, overview, onRefresh }) {
  const { suppliers, facilities, network } = overview;
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [supplier, setSupplier] = useState({ name: '', reliability: 90, avgLeadTimeDays: 10, risk: 'Low', country: 'India', category: 'Electronics' });

  const createSupplier = () => submit(setSaving, setMessage, async () => {
    await api.createSupplier({ tenantId, ...supplier });
    setSupplier({ ...supplier, name: '' });
    await onRefresh();
  }, 'Supplier onboarded.');

  const updateSupplier = (id, updates) => submit(setSaving, setMessage, async () => {
    await api.updateSupplier(id, updates);
    await onRefresh();
  }, 'Supplier risk profile updated.');

  const updateFacility = (id, status) => submit(setSaving, setMessage, async () => {
    await api.updateFacilityStatus(id, status);
    await onRefresh();
  }, 'Facility status updated.');

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[390px_1fr]">
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-bold">Onboard supplier</h2>
          <div className="mt-4 space-y-3">
            <Input label="Supplier name" value={supplier.name} onChange={(value) => setSupplier({ ...supplier, name: value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Country" value={supplier.country} onChange={(value) => setSupplier({ ...supplier, country: value })} />
              <Input label="Category" value={supplier.category} onChange={(value) => setSupplier({ ...supplier, category: value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Reliability" type="number" value={supplier.reliability} onChange={(value) => setSupplier({ ...supplier, reliability: Number(value) })} />
              <Input label="Lead time days" type="number" value={supplier.avgLeadTimeDays} onChange={(value) => setSupplier({ ...supplier, avgLeadTimeDays: Number(value) })} />
            </div>
            <Field label="Risk"><Select value={supplier.risk} onChange={(value) => setSupplier({ ...supplier, risk: value })} options={['Low', 'Medium', 'High']} /></Field>
            <ActionButton icon={Factory} label="Add supplier" busy={saving} onClick={createSupplier} />
            {message ? <Toast message={message} /> : null}
          </div>
        </section>

        <ListPanel title="Supplier scorecards" icon={ShieldAlert} items={suppliers} render={(item) => (
          <SupplierScorecard supplier={item} saving={saving} onSave={(updates) => updateSupplier(item.id, updates)} />
        )} />
      </div>

      <ListPanel title="Facility operations" icon={Factory} items={facilities} render={(facility) => {
        const networkItem = network.find((item) => item.id === facility.id);
        return (
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-semibold">{facility.name}</p>
              <p className="text-sm text-slate-500">{facility.type} · {facility.city} · {networkItem?.throughput || 0}% throughput</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusPill value={facility.status} />
              <Select value={facility.status} onChange={(value) => updateFacility(facility.id, value)} options={['Operational', 'At Risk', 'Paused']} />
            </div>
          </div>
        );
      }} />
    </motion.div>
  );
}

function SupplierScorecard({ supplier, saving, onSave }) {
  const [draft, setDraft] = useState({
    reliability: supplier.reliability,
    avgLeadTimeDays: supplier.avgLeadTimeDays,
    risk: supplier.risk
  });

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_250px] md:items-center">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-semibold">{supplier.name}</p>
          <StatusPill value={supplier.risk} />
        </div>
        <p className="mt-1 text-sm text-slate-500">{supplier.category} from {supplier.country} · {supplier.avgLeadTimeDays} day average lead time</p>
        <div className="mt-3 h-2 rounded-full bg-slate-100">
          <div className="h-2 rounded-full bg-teal-600" style={{ width: `${supplier.reliability}%` }} />
        </div>
      </div>
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <Input label="Reliability" type="number" value={draft.reliability} onChange={(value) => setDraft({ ...draft, reliability: Number(value) })} />
          <Input label="Lead days" type="number" value={draft.avgLeadTimeDays} onChange={(value) => setDraft({ ...draft, avgLeadTimeDays: Number(value) })} />
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Field label="Risk"><Select value={draft.risk} onChange={(value) => setDraft({ ...draft, risk: value })} options={['Low', 'Medium', 'High']} /></Field>
          <button disabled={saving} onClick={() => onSave(draft)} className="self-end rounded-lg bg-slate-950 px-3 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50">Save</button>
        </div>
      </div>
    </div>
  );
}

function AutomationView({ tenantId, overview, onRefresh }) {
  const { recommendations, events } = overview;
  const [running, setRunning] = useState('');
  const [message, setMessage] = useState('');

  const run = (type) => submit(setRunning, setMessage, async () => {
    if (type === 'replenishment') await api.runReplenishment(tenantId);
    if (type === 'demand') await api.simulateDemand(tenantId);
    await onRefresh();
  }, type === 'replenishment' ? 'Optimizer created replenishment shipments.' : 'Demand simulation created new orders.', type);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-bold">Automation cockpit</h2>
            <p className="text-sm text-slate-500">Run operational automation against the live tenant dataset.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionButton icon={Wand2} label="Run replenishment" busy={running === 'replenishment'} onClick={() => run('replenishment')} />
            <ActionButton icon={Sparkles} label="Simulate demand" busy={running === 'demand'} onClick={() => run('demand')} />
          </div>
        </div>
        {message ? <Toast message={message} /> : null}
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <RecommendationPanel tenantId={tenantId} recommendations={recommendations} onRefresh={onRefresh} />
        <ListPanel title="Operational event stream" icon={AlertTriangle} items={events} render={(event) => <EventItem event={event} />} />
      </div>
    </motion.div>
  );
}

function MetricGrid({ metrics }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
      <MetricCard icon={CircleDollarSign} label="Inventory value" value={currency.format(metrics.totalValue)} detail="Across tenant facilities" tone="slate" />
      <MetricCard icon={ShieldAlert} label="Stockout risk" value={metrics.stockoutRisk} detail="SKUs need attention" tone={metrics.stockoutRisk ? 'rose' : 'teal'} />
      <MetricCard icon={CheckCircle2} label="Fill rate" value={`${metrics.fillRate}%`} detail="Open allocation" tone="teal" />
      <MetricCard icon={Truck} label="Delayed loads" value={metrics.delayedShipments} detail="Inbound exceptions" tone={metrics.delayedShipments ? 'amber' : 'teal'} />
      <MetricCard icon={Boxes} label="Open demand" value={number.format(metrics.openDemand)} detail="Units in active orders" tone="slate" />
      <MetricCard icon={Factory} label="Inbound units" value={number.format(metrics.inboundUnits)} detail="Scheduled supply" tone="teal" />
    </div>
  );
}

function ChartPanel({ demand, mix }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="font-bold">Demand, supply, and category mix</h2>
          <p className="text-sm text-slate-500">Forecasted flow changes as orders, receipts, and adjustments are committed.</p>
        </div>
        <Clock3 className="text-slate-400" size={22} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={demand}>
              <defs>
                <linearGradient id="demand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f766e" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="supply" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0369a1" stopOpacity={0.24} />
                  <stop offset="95%" stopColor="#0369a1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#e2e8f0' }} />
              <Area type="monotone" dataKey="demand" stroke="#0f766e" fill="url(#demand)" strokeWidth={2} />
              <Area type="monotone" dataKey="supply" stroke="#0369a1" fill="url(#supply)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={mix}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="category" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <Tooltip formatter={(value) => currency.format(value)} contentStyle={{ borderRadius: 8, borderColor: '#e2e8f0' }} />
              <Bar dataKey="value" fill="#334155" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}

function RecommendationPanel({ tenantId, recommendations, onRefresh, compact = false }) {
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState('');
  const run = () => submit(setRunning, setMessage, async () => {
    await api.runReplenishment(tenantId);
    await onRefresh();
  }, 'Replenishment plan converted into inbound shipments.');

  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="font-bold">Replenishment recommendations</h2>
          {!compact ? <p className="text-sm text-slate-500">Generated from target gaps, inbound coverage, and stock posture.</p> : null}
        </div>
        <button onClick={run} disabled={running || recommendations.length === 0} className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-3 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50">
          <Bot size={16} />
          {running ? 'Running...' : 'Run'}
        </button>
      </div>
      <div className="divide-y divide-slate-100">
        {recommendations.length ? recommendations.slice(0, compact ? 3 : 12).map((rec) => (
          <div key={rec.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{rec.sku} · {rec.name}</p>
                <p className="mt-1 text-sm text-slate-500">{rec.reason} at {rec.facilityName}</p>
              </div>
              <StatusPill value={rec.severity} />
            </div>
            <p className="mt-3 text-sm"><span className="font-semibold">{number.format(rec.replenishQuantity)}</span> units recommended · {rec.projectedDays} sellable days</p>
          </div>
        )) : <p className="p-5 text-sm text-slate-500">No replenishment action needed.</p>}
      </div>
      {message ? <div className="px-5 pb-5"><Toast message={message} /></div> : null}
    </section>
  );
}

function ShipmentCard({ shipment, onRefresh, showActions = false }) {
  const [busy, setBusy] = useState('');
  const update = (status) => submit(setBusy, () => {}, async () => {
    await api.updateShipmentStatus(shipment.id, status);
    await onRefresh();
  }, '', status);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-semibold">{shipment.lane}</p>
          <p className="text-sm text-slate-500">{shipment.quantity.toLocaleString()} units of {shipment.sku} · {shipment.supplierName}</p>
          <p className="text-xs text-slate-500">ETA {shipment.eta} · {shipment.daysUntilEta >= 0 ? `${shipment.daysUntilEta} days out` : `${Math.abs(shipment.daysUntilEta)} days late`}</p>
        </div>
        <StatusPill value={shipment.status} />
      </div>
      <div className="mt-3 h-2 rounded-full bg-slate-100">
        <div className="h-2 rounded-full bg-amber-500" style={{ width: `${shipment.progress}%` }} />
      </div>
      {showActions ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {['Scheduled', 'In Transit', 'Delayed', 'Delivered'].map((status) => (
            <button key={status} disabled={busy === status || shipment.status === status} onClick={() => update(status)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50">
              {busy === status ? 'Updating...' : status}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function OrderCard({ order, onRefresh, showActions = false }) {
  const [busy, setBusy] = useState('');
  const update = (status) => submit(setBusy, () => {}, async () => {
    await api.updateOrderStatus(order.id, status);
    await onRefresh();
  }, '', status);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-semibold">{order.channel} · {order.sku}</p>
          <p className="text-sm text-slate-500">{order.quantity.toLocaleString()} units promised {order.promisedDate} · {order.priority} priority</p>
          <p className="text-xs text-slate-500">{number.format(order.allocatedQuantity)} allocated · {order.allocationRate}% coverage</p>
        </div>
        <StatusPill value={order.status} />
      </div>
      {showActions ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {['Allocated', 'Fulfilled', 'At Risk', 'Cancelled'].map((status) => (
            <button key={status} disabled={busy === status || order.status === status || ['Fulfilled', 'Cancelled'].includes(order.status)} onClick={() => update(status)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50">
              {busy === status ? 'Working...' : status}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function FacilityNetworkItem({ facility }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-semibold">{facility.name}</p>
        <p className="text-sm text-slate-500">{facility.type} in {facility.city}</p>
      </div>
      <div className="text-right">
        <p className="font-bold">{facility.throughput}%</p>
        <p className="text-xs text-slate-500">{facility.exceptions} exceptions</p>
      </div>
    </div>
  );
}

function EventItem({ event }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">{event.title}</p>
        <StatusPill value={event.severity === 'critical' ? 'Critical' : event.severity === 'warning' ? 'Reorder' : 'Healthy'} />
      </div>
      <p className="mt-1 text-sm text-slate-500">{event.detail}</p>
    </div>
  );
}

function ListPanel({ title, icon: Icon, items, render }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2 className="font-bold">{title}</h2>
        <Icon className="text-slate-400" size={22} />
      </div>
      <div className="divide-y divide-slate-100">
        {items.length ? items.map((item) => <div key={item.id} className="p-5">{render(item)}</div>) : <p className="p-5 text-sm text-slate-500">No records yet.</p>}
      </div>
    </section>
  );
}

function NumberGrid({ values, setValues, fields }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {fields.map((field) => (
        <Input key={field} label={fieldLabel(field)} type="number" value={values[field]} onChange={(value) => setValues({ ...values, [field]: Number(value) })} />
      ))}
    </div>
  );
}

function Input({ label, value, onChange, type = 'text' }) {
  return (
    <label className="block text-sm font-medium text-slate-600">
      {label}
      <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-950 outline-none focus:border-slate-500" type={type} value={value ?? ''} onChange={(event) => onChange(event.target.value)} min={type === 'number' ? 0 : undefined} />
    </label>
  );
}

function Field({ label, children }) {
  return (
    <label className="block text-sm font-medium text-slate-600">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Select({ value, onChange, options }) {
  return (
    <select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950 outline-none focus:border-slate-500" value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => {
        const id = Array.isArray(option) ? option[0] : option;
        const label = Array.isArray(option) ? option[1] : option;
        return <option key={id} value={id}>{label}</option>;
      })}
    </select>
  );
}

function ActionButton({ icon: Icon, label, busy, onClick }) {
  return (
    <button disabled={Boolean(busy)} onClick={onClick} className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
      <Icon size={17} />
      {busy ? 'Working...' : label}
    </button>
  );
}

function Toast({ message }) {
  return <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-700">{message}</div>;
}

function LoadingState() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      {Array.from({ length: 5 }).map((_, index) => <div key={index} className="h-32 animate-pulse rounded-lg bg-white" />)}
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="mx-auto mt-16 max-w-xl rounded-lg border border-rose-200 bg-white p-6 text-center shadow-soft">
      <AlertTriangle className="mx-auto text-rose-600" size={34} />
      <h2 className="mt-4 text-xl font-bold">Sentinel could not load</h2>
      <p className="mt-2 text-slate-600">{message}</p>
      <button onClick={onRetry} className="mt-5 rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800">Retry</button>
    </div>
  );
}

function fieldLabel(field) {
  return field.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase());
}

async function submit(setBusy, setMessage, action, success, busyValue = true) {
  setBusy(busyValue);
  if (setMessage) setMessage('');
  try {
    await action();
    if (setMessage && success) setMessage(success);
  } catch (err) {
    if (setMessage) setMessage(err.message || 'Operation failed');
  } finally {
    setBusy(false);
  }
}
