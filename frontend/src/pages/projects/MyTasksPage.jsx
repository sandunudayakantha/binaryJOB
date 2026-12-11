import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { tasksApi } from '../../api/tasks.api.js';
import { companyApi } from '../../api/company.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { DatePicker } from '../../components/atoms/DatePicker.jsx';
import { Select } from '../../components/atoms/Select.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';
import { LoadingScreen } from '../../components/molecules/LoadingScreen.jsx';
import { EmptyState } from '../../components/molecules/EmptyState.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';

export function MyTasksPage() {
  const { companyId } = useParams();
  const qc = useQueryClient();
  const { permissions } = useAuth();
  const canChangeState = hasPermission(permissions, 'tasks:change_state');
  const [plannedDate, setPlannedDate] = useState('');
  const tasksQ = useQuery({ queryKey: ['my-tasks', companyId, plannedDate], queryFn: () => tasksApi.myTasks(companyId, plannedDate ? { plannedDate } : {}) });
  const statesQ = useQuery({ queryKey: ['task-states', companyId], queryFn: () => companyApi.listStates(companyId) });
  const states = statesQ.data?.data || [];

  const changeStateMut = useMutation({
    mutationFn: ({ taskId, toStateId }) => tasksApi.changeState(companyId, taskId, { toStateId, note: '' }),
    onSuccess: () => { toast.success('Task updated'); qc.invalidateQueries({ queryKey: ['my-tasks', companyId] }); },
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

  if (tasksQ.isLoading) return <LoadingScreen />;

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
                  <Card key={task._id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-slate-500">{task.projectId?.key} · {task.projectId?.name}</div>
                        <h4 className="mt-1 font-medium text-slate-900">{task.title}</h4>
                      </div>
                      <Badge color={task.stateId?.color}>{task.stateId?.name}</Badge>
                    </div>
                    {task.description && <p className="mt-2 text-sm text-slate-600 line-clamp-2">{task.description}</p>}
                    <div className="mt-3">
                      <Select value={task.stateId?._id || ''} disabled={!canChangeState} onChange={(e) => changeStateMut.mutate({ taskId: task._id, toStateId: e.target.value })}>
                        {states.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                      </Select>
                      {!canChangeState && <p className="mt-1 text-xs text-slate-500">You don't have permission to change task status.</p>}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
