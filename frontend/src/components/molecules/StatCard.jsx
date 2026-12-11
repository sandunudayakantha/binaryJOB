import { Card } from '../atoms/Card.jsx';

export function StatCard({ label, value, icon: Icon, tone = 'brand' }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    slate: 'bg-slate-100 text-slate-600',
  };
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{value ?? '-'}</p>
        </div>
        {Icon && (
          <div className={`rounded-lg p-3 ${tones[tone] || tones.brand}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
    </Card>
  );
}
