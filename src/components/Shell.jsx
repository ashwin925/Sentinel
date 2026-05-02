import { Activity, Bell, Boxes, Bot, Building2, Factory, RefreshCcw, ShieldCheck, Truck } from 'lucide-react';
import clsx from 'clsx';

const navItems = [
  { id: 'control', label: 'Control Tower', icon: Activity },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'fulfillment', label: 'Fulfillment', icon: Truck },
  { id: 'suppliers', label: 'Supplier Risk', icon: Factory },
  { id: 'automation', label: 'Automation', icon: Bot }
];

export function Shell({ tenants, tenantId, onTenantChange, activeTenant, refreshing, onRefresh, activeView, onViewChange, alertCount = 0, children }) {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-slate-200 bg-white lg:block">
        <div className="flex h-20 items-center gap-3 px-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-950 text-white">
            <ShieldCheck size={24} />
          </div>
          <div>
            <p className="text-lg font-bold">Sentinel</p>
            <p className="text-xs text-slate-500">Supply Chain Command</p>
          </div>
        </div>
        <nav className="space-y-1 px-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
            <button key={item.id} onClick={() => onViewChange(item.id)} className={clsx('flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium', activeView === item.id ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-100')}>
              <Icon size={17} />
              {item.label}
            </button>
            );
          })}
        </nav>
        <div className="absolute bottom-6 left-4 right-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active tenant</p>
          <p className="mt-1 font-semibold">{activeTenant?.name || 'Loading'}</p>
          <p className="text-sm text-slate-500">{activeTenant?.region}</p>
        </div>
      </aside>

      <main className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex min-h-20 flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div>
              <p className="text-sm font-semibold text-slate-500">Real-time multi-tenant inventory orchestration</p>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Sentinel Control Tower</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium">
                <Building2 size={16} />
                <select className="bg-transparent outline-none" value={tenantId} onChange={(event) => onTenantChange(event.target.value)}>
                  {tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name}</option>)}
                </select>
              </label>
              <button onClick={onRefresh} className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800">
                <RefreshCcw className={clsx(refreshing && 'animate-spin')} size={16} />
                Refresh
              </button>
              <button onClick={() => onViewChange('automation')} className="relative rounded-lg border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50" aria-label="Notifications">
                <Bell size={18} />
                {alertCount > 0 ? <span className="absolute -right-1 -top-1 rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white">{alertCount}</span> : null}
              </button>
            </div>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
