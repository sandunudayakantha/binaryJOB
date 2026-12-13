import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { tasksApi } from '../../api/tasks.api.js';
import { companyApi } from '../../api/company.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { DatePicker } from '../../components/atoms/DatePicker.jsx';
import { Select } from '../../components/atoms/Select.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';
import { MyTasksPageSkeleton } from '../../components/molecules/Skeletons.jsx';
import { Skeleton } from '../../components/atoms/Skeleton.jsx';
import { EmptyState } from '../../components/molecules/EmptyState.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';
import { Paperclip, X } from 'lucide-react';

export function MyTasksPage() {
  const { companyId } = useParams();
  const qc = useQueryClient();
  const { permissions } = useAuth();
  const canChangeState = hasPermission(permissions, 'tasks:change_state');
  const [plannedDate, setPlannedDate] = useState('');
  const [taskPreview, setTaskPreview] = useState(null); // { task, top, left, side, pinned }
  const tasksQ = useQuery({ queryKey: ['my-tasks', companyId, plannedDate], queryFn: () => tasksApi.myTasks(companyId, plannedDate ? { plannedDate } : {}) });
  const statesQ = useQuery({ queryKey: ['task-states', companyId], queryFn: () => companyApi.listStates(companyId) });
  const selectedTaskId = taskPreview?.task?._id;
  const taskDetailQ = useQuery({
    queryKey: ['task', companyId, selectedTaskId],
    queryFn: () => tasksApi.get(companyId, selectedTaskId),
    enabled: !!selectedTaskId,
  });
  const states = statesQ.data?.data || [];

  const changeStateMut = useMutation({
    mutationFn: ({ taskId, toStateId }) => tasksApi.changeState(companyId, taskId, { toStateId, note: '' }),
    onSuccess: (_res, vars) => {
      toast.success('Task updated');
      qc.invalidateQueries({ queryKey: ['my-tasks', companyId] });
      if (vars?.taskId) qc.invalidateQueries({ queryKey: ['task', companyId, vars.taskId] });
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update task'),
  });

  const tasks = tasksQ.data?.data || [];
  const grouped = useMemo(() => {
    const map = new Map();
    tasks.forEach((t) => {
      const key = t.plannedDate ? new Date(t.plannedDate).toLocaleDateString() : 'No planned date';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(t);
    });
    return Array.from(map.entries());
  }, [tasks]);

  if (tasksQ.isLoading) return <MyTasksPageSkeleton />;

  return (
    <div>
      <PageHeader title="My Tasks" description="See tasks assigned to you across projects, with day-wise planning." />
      <Card className="p-4 mb-4 max-w-sm">
        <FormField label="Filter by planned date">
          <DatePicker value={plannedDate} onChange={(e) => setPlannedDate(e.target.value)} placeholder="Filter by planned date" />
        </FormField>
      </Card>

      {tasks.length === 0 ? <EmptyState title="No tasks assigned" description="Tasks assigned to you will appear here." /> : (
        <div className="space-y-6">
          {grouped.map(([day, list]) => (
            <div key={day}>
              <h3 className="mb-3 text-sm font-semibold text-slate-700">{day}</h3>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {list.map((task) => (
                  <div
                    key={task._id}
                    role="button"
                    tabIndex={0}
                    className="card p-4 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(59,130,246,0.12)]"
                    onClick={(e) => {
                      e.stopPropagation();
                      setTaskPreview((prev) => (prev?.task?._id === task._id ? null : { task }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.currentTarget.click();
                      }
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs text-slate-500">{task.projectId?.key} · {task.projectId?.name}</div>
                        <h4 className="mt-1 font-medium text-slate-900 break-words">{task.title}</h4>
                      </div>
                      <Badge color={task.stateId?.color}>{task.stateId?.name}</Badge>
                    </div>
                    {task.description && <p className="mt-2 text-sm text-slate-600 whitespace-pre-wrap break-words">{task.description}</p>}
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="text-xs text-slate-500">
                        {task.plannedDate ? `Planned: ${new Date(task.plannedDate).toLocaleDateString()}` : 'No planned date'}
                      </div>
                      {task.attachments?.length ? <span className="inline-flex items-center gap-1 text-xs text-slate-500"><Paperclip size={12} />{task.attachments.length}</span> : null}
                    </div>
                    <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                      <Select value={task.stateId?._id || ''} disabled={!canChangeState} onChange={(e) => changeStateMut.mutate({ taskId: task._id, toStateId: e.target.value })}>
                        {states.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                      </Select>
                      {!canChangeState && <p className="mt-1 text-xs text-slate-500">You don't have permission to change task status.</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {taskPreview && (() => {
        const panelW = 560;
        const payload = taskDetailQ.data?.data || {};
        const detailTask = payload?.task || (payload?.title ? payload : null); // supports {task, activity} or direct task
        const baseTask = taskPreview.task || {};
        const task = {
          ...baseTask,
          ...(detailTask || {}),
          projectId: (detailTask || {}).projectId || baseTask.projectId,
          stateId: (detailTask || {}).stateId || baseTask.stateId,
          assignees: (detailTask || {}).assignees || baseTask.assignees || [],
          attachments: (detailTask || {}).attachments || baseTask.attachments || [],
        };
        const activities = payload?.activity || payload?.activities || detailTask?.activities || baseTask.activities || [];
        const projectName = task?.projectId?.key ? `${task.projectId.key} · ${task.projectId.name}` : (task?.projectId?.name || 'Task');
        return (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" style={{ pointerEvents: 'none' }}>
            <div className="absolute inset-0 bg-slate-900/10 backdrop-blur-[2px]" style={{ pointerEvents: 'auto' }} onClick={() => setTaskPreview(null)} />
            <div className="relative w-full" style={{ maxWidth: panelW, pointerEvents: 'auto' }} onClick={(e) => e.stopPropagation()}>
              <div className="relative rounded-2xl border border-white/70 bg-white/90 shadow-[0_20px_50px_rgba(15,23,42,0.18)] backdrop-blur-2xl p-4 origin-center animate-[previewPop_.18s_ease-out]">

                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 truncate">{projectName}</div>
                    <div className="text-sm font-semibold text-slate-900 break-words">{task?.title || baseTask?.title || 'Task details'}</div>
                  </div>
                  <button type="button" className="rounded-lg p-1 text-slate-500 hover:bg-white/70 shrink-0" onClick={() => setTaskPreview(null)}><X size={14} /></button>
                </div>

                <div className="space-y-3 max-h-[calc(100vh-12rem)] overflow-y-auto pr-1">
                  {taskDetailQ.isLoading && (
                    <div className="space-y-2">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3.5 w-full" />
                      <Skeleton className="h-3.5 w-2/3" />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {task?.stateId?.name && <Badge color={task.stateId?.color}>{task.stateId.name}</Badge>}
                    {task?.priority && <Badge className={task.priority === 'URGENT' ? 'bg-red-100 text-red-700 border-red-200' : task.priority === 'HIGH' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-700 border-slate-300'}>{task.priority}</Badge>}
                    {task?.plannedDate && <span className="text-[11px] text-slate-500">Planned: {new Date(task.plannedDate).toLocaleDateString()}</span>}
                    {task?.dueDate && <span className="text-[11px] text-slate-500">Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
                  </div>

                  {canChangeState && states.length > 0 && task?._id && (
                    <div onClick={(e) => e.stopPropagation()}>
                      <div className="text-[11px] font-medium text-slate-500 mb-1">Status</div>
                      <Select value={task.stateId?._id || ''} onChange={(e) => changeStateMut.mutate({ taskId: task._id, toStateId: e.target.value })}>
                        {states.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                      </Select>
                    </div>
                  )}

                  <div>
                    <div className="text-[11px] font-medium text-slate-500 mb-1">Assignees</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(task?.assignees || []).length ? task.assignees.map((u) => (
                        <span key={u._id || u.email || u.name} className="inline-flex items-center rounded-full border border-white/70 bg-white/70 px-2 py-0.5 text-[11px] text-slate-700">{u.name || u.email || 'User'}</span>
                      )) : <span className="text-xs text-slate-500">Unassigned</span>}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-slate-500 mb-1">Description</div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{task?.description || 'No description.'}</p>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-slate-500 mb-1">Attachments</div>
                    {task?.attachments?.length ? (
                      <div className="grid grid-cols-2 gap-2">
                        {task.attachments.map((a, i) => {
                          const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');
                          const src = a.url?.startsWith('http') ? a.url : `${base}${a.url}`;
                          return (
                            <a key={a._id || a.url || i} href={src} target="_blank" rel="noreferrer" className="block rounded-xl overflow-hidden border border-white/70 bg-white/60 hover:bg-white/90 transition">
                              <img src={src} alt={a.filename || 'attachment'} className="h-24 w-full object-cover" />
                              <div className="px-2 py-1 text-[10px] text-slate-600 truncate">{a.filename || 'Attachment'}</div>
                            </a>
                          );
                        })}
                      </div>
                    ) : <div className="text-xs text-slate-500">No attachments.</div>}
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-slate-500 mb-1">Activity / Notes</div>
                    {activities?.length ? (
                      <div className="space-y-2 max-h-[180px] overflow-auto pr-1">
                        {activities.map((a) => (
                          <div key={a._id} className="rounded-xl border border-white/70 bg-white/55 px-3 py-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-slate-700">{a.actorId?.name || 'User'} · {String(a.type || '').replaceAll('_', ' ').toLowerCase()}</span>
                              <span className="text-[10px] text-slate-400">{a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}</span>
                            </div>
                            {a.note && <p className="mt-1 text-xs text-slate-600 whitespace-pre-wrap">{a.note}</p>}
                          </div>
                        ))}
                      </div>
                    ) : <div className="text-xs text-slate-500">{taskDetailQ.isLoading ? 'Loading activity…' : 'No activity yet.'}</div>}
                  </div>

                  {taskDetailQ.isError && <div className="text-xs text-red-600">Failed to load full task details.</div>}
                </div>

                <div className="mt-3 text-[10px] text-slate-400">Click outside to close</div>
              </div>
            </div>
            <style>{`
              @keyframes previewPop { from { opacity: 0; transform: translateY(8px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
            `}</style>
          </div>
        );
      })()}
    </div>
  );
}
