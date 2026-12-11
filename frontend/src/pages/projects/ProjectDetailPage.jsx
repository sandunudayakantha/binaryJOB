import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { projectsApi } from '../../api/projects.api.js';
import { tasksApi } from '../../api/tasks.api.js';
import { companyApi } from '../../api/company.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { Modal } from '../../components/organisms/Modal.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { Select } from '../../components/atoms/Select.jsx';
import { Textarea } from '../../components/atoms/Textarea.jsx';
import { LoadingScreen } from '../../components/molecules/LoadingScreen.jsx';
import { EmptyState } from '../../components/molecules/EmptyState.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';

export function ProjectDetailPage() {
  const { companyId, projectId } = useParams();
  const qc = useQueryClient();
  const { user, permissions } = useAuth();
  const canCreateTask = hasPermission(permissions, 'tasks:create');
  const canManageProject = hasPermission(permissions, ['projects:update', '*']);
  const canUpdateTask = hasPermission(permissions, 'tasks:update');
  const canChangeState = hasPermission(permissions, 'tasks:change_state');
  const [open, setOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [note, setNote] = useState('');
  const [filters, setFilters] = useState({ plannedDate: '', search: '' });
  const [form, setForm] = useState({ title: '', description: '', priority: 'MEDIUM', stateId: '', assignees: [], plannedDate: '', dueDate: '', attachments: [] });
  const [memberForm, setMemberForm] = useState({ userId: '', projectRole: 'MEMBER' });

  const projectQ = useQuery({ queryKey: ['project', companyId, projectId], queryFn: () => projectsApi.get(companyId, projectId) });
  const tasksQ = useQuery({ queryKey: ['tasks', companyId, projectId, filters], queryFn: () => tasksApi.list(companyId, projectId, { ...filters, plannedDate: filters.plannedDate || undefined, search: filters.search || undefined }) });
  const statesQ = useQuery({ queryKey: ['task-states', companyId], queryFn: () => companyApi.listStates(companyId) });
  const projectMembersQ = useQuery({ queryKey: ['project-members', companyId, projectId], queryFn: () => projectsApi.listMembers(companyId, projectId) });
  const companyMembersQ = useQuery({ queryKey: ['members', companyId], queryFn: () => companyApi.listMembers(companyId) });
  const taskDetailQ = useQuery({ queryKey: ['task', companyId, selectedTask?._id], queryFn: () => tasksApi.get(companyId, selectedTask._id), enabled: !!selectedTask?._id });

  const createMut = useMutation({
    mutationFn: (payload) => tasksApi.create(companyId, projectId, payload),
    onSuccess: () => { toast.success('Task created'); qc.invalidateQueries({ queryKey: ['tasks', companyId, projectId] }); setOpen(false); setForm({ title: '', description: '', priority: 'MEDIUM', stateId: '', assignees: [], plannedDate: '', dueDate: '', attachments: [] }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to create task'),
  });

  const addMemberMut = useMutation({
    mutationFn: (payload) => projectsApi.addMember(companyId, projectId, payload),
    onSuccess: () => { toast.success('Member added to project'); qc.invalidateQueries({ queryKey: ['project-members', companyId, projectId] }); setMemberOpen(false); setMemberForm({ userId: '', projectRole: 'MEMBER' }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to add project member'),
  });

  const changeStateMut = useMutation({
    mutationFn: ({ taskId, toStateId, note }) => tasksApi.changeState(companyId, taskId, { toStateId, note }),
    onSuccess: () => { toast.success('Task state updated'); qc.invalidateQueries({ queryKey: ['tasks', companyId, projectId] }); qc.invalidateQueries({ queryKey: ['task', companyId, selectedTask?._id] }); setNote(''); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update state'),
  });

  const addNoteMut = useMutation({
    mutationFn: ({ taskId, note }) => tasksApi.addNote(companyId, taskId, note),
    onSuccess: () => { toast.success('Note added'); qc.invalidateQueries({ queryKey: ['task', companyId, selectedTask?._id] }); setNote(''); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to add note'),
  });

  const project = projectQ.data?.data;
  const tasks = tasksQ.data?.data || [];
  const states = statesQ.data?.data || [];
  const projectMembers = projectMembersQ.data?.data || [];
  const companyMembers = companyMembersQ.data?.data || [];
  const taskDetail = taskDetailQ.data?.data;

  const grouped = useMemo(() => {
    const map = new Map();
    states.forEach((s) => map.set(String(s._id), { state: s, tasks: [] }));
    tasks.forEach((t) => {
      const key = String(t.stateId?._id || t.stateId);
      if (!map.has(key)) map.set(key, { state: t.stateId || { _id: key, name: 'Unknown', color: '#94a3b8' }, tasks: [] });
      map.get(key).tasks.push(t);
    });
    return Array.from(map.values());
  }, [states, tasks]);

  if (projectQ.isLoading) return <LoadingScreen />;

  return (
    <div>
      <PageHeader
        title={project?.name || 'Project'}
        description={project?.description || 'Manage tasks, assignees, and day-wise planning.'}
        action={<div className="flex gap-2">{canManageProject && <Button variant="secondary" onClick={() => setMemberOpen(true)}>Add project member</Button>}{canCreateTask && <Button onClick={() => setOpen(true)}>Create task</Button>}</div>}
      />

      <Card className="p-4 mb-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label="Filter by planned date">
            <Input type="date" value={filters.plannedDate} onChange={(e) => setFilters({ ...filters, plannedDate: e.target.value })} />
          </FormField>
          <FormField label="Search">
            <Input value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder="Search tasks..." />
          </FormField>
          <div className="flex items-end">
            <Button variant="secondary" onClick={() => setFilters({ plannedDate: '', search: '' })}>Clear filters</Button>
          </div>
        </div>
      </Card>

      <div className="mb-4 flex flex-wrap gap-2">
        {projectMembers.map((m) => (
          <Badge key={m._id} className="bg-slate-100 text-slate-700">{m.userId?.name} ({m.projectRole.toLowerCase()})</Badge>
        ))}
        {!projectMembers.length && <span className="text-sm text-slate-500">No project members yet.</span>}
      </div>

      {tasksQ.isLoading ? <LoadingScreen /> : tasks.length === 0 ? (
        <EmptyState title="No tasks found" description={canCreateTask ? "Create a task or adjust filters." : "No tasks found for the selected filters."} action={canCreateTask ? <Button onClick={() => setOpen(true)}>Create task</Button> : null} />
      ) : (
        <div className="grid gap-4 xl:grid-cols-4 lg:grid-cols-2">
          {grouped.map(({ state, tasks: list }) => (
            <div key={state._id} className="rounded-xl bg-slate-100/70 p-3 min-h-[200px]">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: state.color || '#64748b' }} />
                  <h3 className="text-sm font-semibold text-slate-800">{state.name}</h3>
                </div>
                <span className="text-xs text-slate-500">{list.length}</span>
              </div>
              <div className="space-y-3">
                {list.map((task) => (
                  <button key={task._id} onClick={() => setSelectedTask(task)} className="w-full text-left card p-4 hover:shadow-md transition">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-medium text-slate-900">{task.title}</h4>
                      <Badge className={task.priority === 'URGENT' ? 'bg-red-100 text-red-700' : task.priority === 'HIGH' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'}>{task.priority}</Badge>
                    </div>
                    {task.description && <p className="mt-2 text-sm text-slate-600 line-clamp-2">{task.description}</p>}
                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                      {task.plannedDate && <span>Planned: {new Date(task.plannedDate).toLocaleDateString()}</span>}
                      {task.assignees?.length ? <span>{task.assignees.length} assignee(s)</span> : <span>Unassigned</span>}
                      {task.attachments?.length ? <span>{task.attachments.length} attachment(s)</span> : null}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal title="Create task" open={open} onClose={() => setOpen(false)} wide>
        <form onSubmit={(e) => { e.preventDefault(); createMut.mutate(form); }} className="space-y-4">
          <FormField label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></FormField>
          <FormField label="Description"><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Priority">
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option>
              </Select>
            </FormField>
            <FormField label="State">
              <Select value={form.stateId} onChange={(e) => setForm({ ...form, stateId: e.target.value })}>
                <option value="">Default state</option>
                {states.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </Select>
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Planned date (day-wise)"><Input type="date" value={form.plannedDate} onChange={(e) => setForm({ ...form, plannedDate: e.target.value })} /></FormField>
            <FormField label="Due date"><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></FormField>
          </div>
          <FormField label="Assign members">
            <Select multiple value={form.assignees} onChange={(e) => setForm({ ...form, assignees: Array.from(e.target.selectedOptions).map((o) => o.value) })} className="min-h-[100px]">
              {projectMembers.map((m) => <option key={m.userId?._id} value={m.userId?._id}>{m.userId?.name} ({m.userId?.email})</option>)}
            </Select>
            <p className="mt-1 text-xs text-slate-500">Hold Ctrl/Cmd to select multiple. Add members to the project first.</p>
          </FormField>
          <FormField label="Attachments (images)">
            <Input type="file" accept="image/*" multiple onChange={(e) => setForm({ ...form, attachments: Array.from(e.target.files || []) })} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMut.isPending}>Create task</Button>
          </div>
        </form>
      </Modal>

      <Modal title="Add project member" open={memberOpen} onClose={() => setMemberOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); addMemberMut.mutate(memberForm); }} className="space-y-4">
          <FormField label="Company member">
            <Select value={memberForm.userId} onChange={(e) => setMemberForm({ ...memberForm, userId: e.target.value })} required>
              <option value="">Select member</option>
              {companyMembers.filter((m) => m.status === 'ACTIVE').map((m) => <option key={m.userId?._id} value={m.userId?._id}>{m.userId?.name} ({m.userId?.email})</option>)}
            </Select>
          </FormField>
          <FormField label="Project role">
            <Select value={memberForm.projectRole} onChange={(e) => setMemberForm({ ...memberForm, projectRole: e.target.value })}>
              <option value="MEMBER">Member</option>
              <option value="MANAGER">Manager</option>
              <option value="OWNER">Owner</option>
            </Select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setMemberOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={addMemberMut.isPending}>Add to project</Button>
          </div>
        </form>
      </Modal>

      <Modal title={selectedTask?.title || 'Task'} open={!!selectedTask} onClose={() => { setSelectedTask(null); setNote(''); }} wide>
        {taskDetailQ.isLoading ? <LoadingScreen /> : taskDetail && (
          <div className="space-y-5">
            {(() => {
              const isAssignee = (taskDetail.task?.assignees || []).some((u) => String(u._id || u) === String(user?._id));
              const canChangeThisTask = canUpdateTask || (canChangeState && isAssignee);
              return (
                <>
            <div className="flex flex-wrap gap-2">
              <Badge color={taskDetail.task?.stateId?.color}>{taskDetail.task?.stateId?.name}</Badge>
              <Badge>{taskDetail.task?.priority}</Badge>
              {taskDetail.task?.plannedDate && <Badge>Planned: {new Date(taskDetail.task.plannedDate).toLocaleDateString()}</Badge>}
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{taskDetail.task?.description || 'No description.'}</p>

            <div>
              <div className="text-sm font-medium text-slate-900 mb-2">Assignees</div>
              <div className="flex flex-wrap gap-2">
                {(taskDetail.task?.assignees || []).map((u) => <Badge key={u._id}>{u.name}</Badge>)}
                {!taskDetail.task?.assignees?.length && <span className="text-sm text-slate-500">Unassigned</span>}
              </div>
            </div>

            {taskDetail.task?.attachments?.length > 0 && (
              <div>
                <div className="text-sm font-medium text-slate-900 mb-2">Attachments</div>
                <div className="flex flex-wrap gap-3">
                  {taskDetail.task.attachments.map((a) => {
                    const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');
                    const src = a.url?.startsWith('http') ? a.url : `${base}${a.url}`;
                    return (
                      <a key={a._id || a.url} href={src} target="_blank" rel="noreferrer" className="block">
                        <img src={src} alt={a.filename} className="h-20 w-20 rounded-lg object-cover border border-slate-200" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <FormField label="Change state / note">
                <div className="flex gap-2">
                  <Select id="state-change" defaultValue={taskDetail.task?.stateId?._id} disabled={!canChangeThisTask} onChange={(e) => {
                    const toStateId = e.target.value;
                    if (toStateId && toStateId !== String(taskDetail.task?.stateId?._id)) {
                      changeStateMut.mutate({ taskId: taskDetail.task._id, toStateId, note });
                    }
                  }}>
                    {states.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                  </Select>
                </div>
                {!canChangeThisTask && <p className="mt-1 text-xs text-slate-500">You can only change status for tasks assigned to you.</p>}
              </FormField>
            </div>
            <FormField label="Add note">
              <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note for this task..." />
            </FormField>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => note.trim() && addNoteMut.mutate({ taskId: taskDetail.task._id, note })} disabled={!note.trim() || addNoteMut.isPending || !canChangeThisTask}>Add note</Button>
            </div>

            <div>
              <div className="text-sm font-medium text-slate-900 mb-2">Activity</div>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {(taskDetail.activity || []).map((a) => (
                  <div key={a._id} className="rounded-lg border border-slate-200 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-800">{a.actorId?.name || 'User'}</span>
                      <span className="text-xs text-slate-500">{new Date(a.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="mt-1 text-slate-600">
                      {a.type === 'STATE_CHANGED' ? `Changed state from ${a.fromStateId?.name || '-'} to ${a.toStateId?.name || '-'}` : a.type.replace('_', ' ').toLowerCase()}
                    </div>
                    {a.note && <div className="mt-2 text-slate-700 whitespace-pre-wrap">{a.note}</div>}
                  </div>
                ))}
                {!taskDetail.activity?.length && <div className="text-sm text-slate-500">No activity yet.</div>}
              </div>
            </div>
                </>
              );
            })()}
          </div>
        )}
      </Modal>
    </div>
  );
}
