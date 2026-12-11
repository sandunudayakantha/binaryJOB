export function EmptyState({ title = 'Nothing here yet', description, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-blue-200/80 bg-white/[0.45] p-10 text-center backdrop-blur-md">
      <h3 className="text-base font-medium text-slate-900">{title}</h3>
      {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
