import { Card } from '../atoms/Card.jsx';

export function StatCard({ label, value, icon: Icon, tone = 'brand' }) {
  const tones = {
    brand: 'bg-blue-100/70 text-blue-700',
    green: 'bg-emerald-100/70 text-emerald-700',
    amber: 'bg-amber-100/70 text-amber-700',
    slate: 'bg-slate-100/80 text-slate-700',
  };
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{value ?? '-'}</p>
        </div>
        {Icon && (
          <div className={`rounded-2xl p-3 border border-white/80 ${tones[tone] || tones.brand}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
    </Card>
  );
}
