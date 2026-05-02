import { PackageCheck } from 'lucide-react';
import { StatusPill } from './StatusPill';

export function InventoryTable({ inventory, onSelect }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="font-bold">Inventory posture</h2>
          <p className="text-sm text-slate-500">Available stock, reorder exposure, and working capital.</p>
        </div>
        <PackageCheck className="text-slate-400" size={22} />
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">SKU</th>
              <th className="px-5 py-3">Facility</th>
              <th className="px-5 py-3 text-right">On hand</th>
              <th className="px-5 py-3 text-right">Reserved</th>
              <th className="px-5 py-3 text-right">Available</th>
              <th className="px-5 py-3 text-right">Inbound</th>
              <th className="px-5 py-3 text-right">Target gap</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inventory.map((item) => (
              <tr key={item.id} onClick={() => onSelect(item)} className="cursor-pointer hover:bg-slate-50">
                <td className="px-5 py-4">
                  <p className="font-semibold">{item.sku}</p>
                  <p className="text-slate-500">{item.name}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="font-medium">{item.facilityName}</p>
                  <p className="text-slate-500">{item.city}</p>
                </td>
                <td className="px-5 py-4 text-right font-semibold">{item.onHand.toLocaleString()}</td>
                <td className="px-5 py-4 text-right">{item.reserved.toLocaleString()}</td>
                <td className="px-5 py-4 text-right">{item.available.toLocaleString()}</td>
                <td className="px-5 py-4 text-right">{item.inbound?.toLocaleString?.() || 0}</td>
                <td className="px-5 py-4 text-right">{item.targetGap?.toLocaleString?.() || 0}</td>
                <td className="px-5 py-4"><StatusPill value={item.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
