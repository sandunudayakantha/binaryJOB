import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
import { ImageEditorModal } from '../../components/organisms/ImageEditorModal.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { DatePicker } from '../../components/atoms/DatePicker.jsx';
import { Select } from '../../components/atoms/Select.jsx';
import { Textarea } from '../../components/atoms/Textarea.jsx';
import {
  ProjectDetailPageSkeleton,
  ProjectBoardSkeleton,
  TaskDetailSkeleton,
} from '../../components/molecules/Skeletons.jsx';
import { EmptyState } from '../../components/molecules/EmptyState.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';
import { Paperclip, UserPlus, ImagePlus, GripVertical, Trash2, X, ChevronLeft, ChevronRight } from 'lucide-react';

const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

/**
 * Position a floating preview panel next to its trigger, always keeping the
 * whole panel inside the viewport (even when the trigger is near the bottom).
 */
const getAnchoredPanelPosition = ({ anchorEl, panelWidth, panelHeight, gap = 14, margin = 12 }) => {
  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800;
  const width = Math.min(panelWidth, viewportW - margin * 2);
  const maxHeight = viewportH - margin * 2;
  const height = Math.min(panelHeight || 320, maxHeight);
  const rect = anchorEl?.getBoundingClientRect?.();

  if (!rect) {
    return {
      side: 'right',
      top: clamp((viewportH - height) / 2, margin, viewportH - height - margin),
      left: clamp(viewportW - width - margin, margin, viewportW - width - margin),
      width,
      maxHeight,
    };
  }

  const spaceRight = viewportW - rect.right - gap - margin;
  const spaceLeft = rect.left - gap - margin;
  const side = spaceRight >= width || spaceRight >= spaceLeft ? 'right' : 'left';
  const rawLeft = side === 'right' ? rect.right + gap : rect.left - gap - width;
  const left = clamp(rawLeft, margin, viewportW - width - margin);
  const top = clamp(rect.top + rect.height / 2 - height / 2, margin, viewportH - height - margin);

  return { side, top, left, width, maxHeight };
};

export function ProjectDetailPage() {
  const { companyId, projectId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const qc = useQueryClient();
  const { user, permissions } = useAuth();
  const canCreateTask = hasPermission(permissions, 'tasks:create');
  const canEditProject = hasPermission(permissions, 'projects:update');
  const canManageProjectMembers = hasPermission(permissions, 'projects:members');
  const canDeleteProject = hasPermission(permissions, 'projects:delete');
  const canUpdateTask = hasPermission(permissions, 'tasks:update');
  const canAssignTasks = hasPermission(permissions, 'tasks:assign');
  const canChangeState = hasPermission(permissions, 'tasks:change_state');
  const canComment = hasPermission(permissions, 'tasks:comment');
  const canAttachTasks = hasPermission(permissions, 'tasks:attach');
  const canDeleteTask = hasPermission(permissions, 'tasks:delete');
  const canManageAnyTask = hasPermission(permissions, 'tasks:manage');
  const canEditTask = canUpdateTask || canAssignTasks;
  const [open, setOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [note, setNote] = useState('');
  const [filters, setFilters] = useState({ plannedDate: '', search: '' });
  const [form, setForm] = useState({ title: '', description: '', priority: 'MEDIUM', stateId: '', assignees: [], plannedDate: '', dueDate: '', attachments: [] });
  const [memberForm, setMemberForm] = useState({ userId: '', projectRole: 'MEMBER' });
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({ name: '', key: '', description: '', status: 'ACTIVE', startDate: '', endDate: '' });
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [dragTaskId, setDragTaskId] = useState(null);
  const [dragOverStateId, setDragOverStateId] = useState(null);
  const [confirmDeleteTask, setConfirmDeleteTask] = useState(null);
  const [attachmentPreview, setAttachmentPreview] = useState(null); // { task, index, anchorEl, pinned }
  const [assigneePreview, setAssigneePreview] = useState(null); // { task, anchorEl, pinned }
  const [imageEditor, setImageEditor] = useState({ open: false, files: [], target: null }); // target: { type: 'task', taskId } | { type: 'form' }
  const [fileDragOverTaskId, setFileDragOverTaskId] = useState(null);
  const attachmentPanelRef = useRef(null);
  const [attachmentPanelHeight, setAttachmentPanelHeight] = useState(420);
  const assigneePanelRef = useRef(null);
  const [assigneePanelHeight, setAssigneePanelHeight] = useState(320);
  const [, setPreviewRepositionTick] = useState(0);

  const projectQ = useQuery({ queryKey: ['project', companyId, projectId], queryFn: () => projectsApi.get(companyId, projectId) });
  const tasksQ = useQuery({ queryKey: ['tasks', companyId, projectId, filters], queryFn: () => tasksApi.list(companyId, projectId, { ...filters, plannedDate: filters.plannedDate || undefined, search: filters.search || undefined }) });
  const statesQ = useQuery({ queryKey: ['task-states', companyId], queryFn: () => companyApi.listStates(companyId) });
  const projectMembersQ = useQuery({ queryKey: ['project-members', companyId, projectId], queryFn: () => projectsApi.listMembers(companyId, projectId) });
  const companyMembersQ = useQuery({ queryKey: ['members', companyId], queryFn: () => companyApi.listMembers(companyId) });
  const taskDetailQ = useQuery({ queryKey: ['task', companyId, selectedTask?._id], queryFn: () => tasksApi.get(companyId, selectedTask._id), enabled: !!selectedTask?._id });
  const projectsQ = useQuery({ queryKey: ['projects', companyId], queryFn: () => projectsApi.list(companyId) });

  // Measure both previews so they can be clamped fully inside the viewport.
  // offsetHeight is used (not getBoundingClientRect) because the entrance
  // animation scales the panel and would otherwise leave a stale measurement.
  useLayoutEffect(() => {
    if (!attachmentPreview || !attachmentPanelRef.current) return undefined;
    const el = attachmentPanelRef.current;
    const update = () => setAttachmentPanelHeight(el.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [attachmentPreview?.task?._id, attachmentPreview?.index, attachmentPreview?.pinned]);

  useLayoutEffect(() => {
    if (!assigneePreview || !assigneePanelRef.current) return undefined;
    const el = assigneePanelRef.current;
    const update = () => setAssigneePanelHeight(el.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [assigneePreview?.task?._id, assigneePreview?.pinned]);

  // Keep a pinned/hover preview attached to its trigger while the page scrolls.
  useEffect(() => {
    if (!attachmentPreview && !assigneePreview) return undefined;
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setPreviewRepositionTick((tick) => tick + 1);
      });
    };
    window.addEventListener('resize', schedule);
    document.addEventListener('scroll', schedule, true);
    return () => {
      window.removeEventListener('resize', schedule);
      document.removeEventListener('scroll', schedule, true);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [attachmentPreview]);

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

  const updateProjectMut = useMutation({
    mutationFn: (payload) => projectsApi.update(companyId, projectId, payload),
    onSuccess: () => {
      toast.success('Project updated');
      qc.invalidateQueries({ queryKey: ['project', companyId, projectId] });
      qc.invalidateQueries({ queryKey: ['projects', companyId] });
      setEditProjectOpen(false);
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update project'),
  });

  const deleteProjectMut = useMutation({
    mutationFn: () => projectsApi.remove(companyId, projectId),
    onSuccess: () => {
      toast.success('Project deleted');
      qc.invalidateQueries({ queryKey: ['projects', companyId] });
      setDeleteProjectOpen(false);
      setDeleteConfirmText('');
      navigate(`/c/${companyId}/projects`);
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to delete project'),
  });

  const changeStateMut = useMutation({
    mutationFn: ({ taskId, toStateId, note, silent }) => tasksApi.changeState(companyId, taskId, { toStateId, note, silent }),
    onMutate: async ({ taskId, toStateId }) => {
      const toState = states.find((s) => String(s._id) === String(toStateId));
      // Snapshot all task list caches for this project (all filters) so we can rollback on error.
      const previousEntries = qc.getQueriesData({ queryKey: ['tasks', companyId, projectId] });

      const applyOptimistic = () => {
        qc.setQueriesData({ queryKey: ['tasks', companyId, projectId] }, (oldData) => {
          const list = Array.isArray(oldData?.data) ? oldData.data : (Array.isArray(oldData) ? oldData : null);
          if (!list) return oldData;
          const next = list.map((t) => {
            if (String(t._id) !== String(taskId)) return t;
            const nextState = toState
              ? { ...(typeof t.stateId === 'object' && t.stateId ? t.stateId : {}), ...toState }
              : { ...(typeof t.stateId === 'object' && t.stateId ? t.stateId : {}), _id: toStateId };
            return { ...t, stateId: nextState };
          });
          return Array.isArray(oldData?.data) ? { ...oldData, data: next } : next;
        });
      };

      // Apply immediately so the dropped card stays in the target column.
      applyOptimistic();

      // Keep selected/detail state in sync if open.
      if (selectedTask?._id && String(selectedTask._id) === String(taskId)) {
        setSelectedTask((prev) => {
          if (!prev) return prev;
          const nextState = toState
            ? { ...(typeof prev.stateId === 'object' && prev.stateId ? prev.stateId : {}), ...toState }
            : { ...(typeof prev.stateId === 'object' && prev.stateId ? prev.stateId : {}), _id: toStateId };
          return { ...prev, stateId: nextState };
        });
      }

      // Cancel in-flight task list fetches, then re-apply optimistic state so it can't be overwritten.
      await qc.cancelQueries({ queryKey: ['tasks', companyId, projectId] });
      applyOptimistic();

      return { previousEntries, taskId };
    },
    onError: (e, _vars, ctx) => {
      ctx?.previousEntries?.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error(e?.response?.data?.message || 'Failed to update state');
    },
    onSuccess: (res, vars) => {
      const serverTask = res?.data || res; // API client returns response body; support both shapes.
      const serverState = serverTask?.stateId;
      if (serverTask?._id && serverState) {
        // Merge server-confirmed state into cache without refetching the whole list (prevents disappear/flicker).
        qc.setQueriesData({ queryKey: ['tasks', companyId, projectId] }, (oldData) => {
          const list = Array.isArray(oldData?.data) ? oldData.data : (Array.isArray(oldData) ? oldData : null);
          if (!list) return oldData;
          const next = list.map((t) => (String(t._id) === String(serverTask._id) ? { ...t, stateId: serverState } : t));
          return Array.isArray(oldData?.data) ? { ...oldData, data: next } : next;
        });
        if (selectedTask?._id && String(selectedTask._id) === String(serverTask._id)) {
          setSelectedTask((prev) => (prev ? { ...prev, stateId: serverState } : prev));
        }
      }

      // Keep task detail fresh, but don't refetch the board list (the optimistic card is already in place).
      if (vars?.taskId) qc.invalidateQueries({ queryKey: ['task', companyId, vars.taskId], refetchType: 'active' });
      if (vars?.showToast) toast.success('Task state updated');
    },
  });

  const addNoteMut = useMutation({
    mutationFn: ({ taskId, note }) => tasksApi.addNote(companyId, taskId, note),
    onSuccess: () => { toast.success('Note added'); qc.invalidateQueries({ queryKey: ['task', companyId, selectedTask?._id] }); setNote(''); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to add note'),
  });

  const updateTaskMut = useMutation({
    mutationFn: ({ taskId, payload }) => tasksApi.update(companyId, taskId, payload),
    onSuccess: () => {
      toast.success('Task updated');
      qc.invalidateQueries({ queryKey: ['tasks', companyId, projectId] });
      qc.invalidateQueries({ queryKey: ['task', companyId, selectedTask?._id] });
      setEditingTaskId(null);
      setOpen(false);
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update task'),
  });

  const addAttachmentsMut = useMutation({
    mutationFn: ({ taskId, files }) => tasksApi.addAttachments(companyId, taskId, files),
    onSuccess: () => {
      toast.success('Attachments uploaded');
      qc.invalidateQueries({ queryKey: ['tasks', companyId, projectId] });
      qc.invalidateQueries({ queryKey: ['task', companyId, selectedTask?._id] });
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to upload attachments'),
  });

  const deleteTaskMut = useMutation({
    mutationFn: (taskId) => tasksApi.remove(companyId, taskId),
    onSuccess: (_res, taskId) => {
      toast.success('Task deleted');
      if (selectedTask?._id && String(selectedTask._id) === String(taskId)) setSelectedTask(null);
      setConfirmDeleteTask(null);
      qc.invalidateQueries({ queryKey: ['tasks', companyId, projectId] });
      qc.invalidateQueries({ queryKey: ['projects', companyId] });
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to delete task'),
  });

  const project = projectQ.data?.data;
  const tasks = tasksQ.data?.data || [];
  const states = statesQ.data?.data || [];

  // Deep link from a notification: ?task=<id> opens that task's detail modal.
  useEffect(() => {
    const focusTaskId = searchParams.get('task');
    if (!focusTaskId) return;
    const match = tasks.find((task) => String(task._id) === String(focusTaskId));
    if (!match) return;
    setSelectedTask(match);
    const next = new URLSearchParams(searchParams);
    next.delete('task');
    setSearchParams(next, { replace: true });
  }, [tasks, searchParams, setSearchParams]);
  const projectMembers = projectMembersQ.data?.data || [];
  const companyMembers = companyMembersQ.data?.data || [];
  const taskDetail = taskDetailQ.data?.data;
  const allProjects = projectsQ.data?.data || [];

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

  const openEditModal = (task, e) => {
    e?.stopPropagation?.();
    // Swap the task detail modal into the edit form instead of stacking a second modal behind it.
    setSelectedTask(null);
    setNote('');
    setEditingTaskId(task?._id || null);
    setForm({
      title: task?.title || '',
      description: task?.description || '',
      priority: task?.priority || 'MEDIUM',
      stateId: task?.stateId ? String(task.stateId._id || task.stateId) : '',
      assignees: (task?.assignees || []).map((u) => String(u._id || u)),
      plannedDate: task?.plannedDate || '',
      dueDate: task?.dueDate || '',
      attachments: [],
    });
    setOpen(true);
  };

  const currentUserId = user?._id || user?.id;
  const isAssigneeOf = (task) => (task?.assignees || []).some((u) => String(u?._id || u) === String(currentUserId));
  const canManageStatusOf = (task) => canChangeState && (canManageAnyTask || isAssigneeOf(task));
  const canNoteOn = (task) => canComment && (canManageAnyTask || isAssigneeOf(task));
  const canDragTask = (task) => canManageStatusOf(task);

  const handleDropOnState = async (stateId) => {
    const task = tasks.find((t) => String(t._id) === String(dragTaskId));
    const sourceStateId = dragTaskId ? String(task?.stateId?._id || task?.stateId || '') : '';
    setDragOverStateId(null);
    setDragTaskId(null);
    if (!task) return;
    if (String(stateId) === sourceStateId) return;
    if (!canDragTask(task)) {
      toast.error('You can only move tasks assigned to you');
      return;
    }
    // Optimistic local move happens in onMutate; API updates silently in background.
    changeStateMut.mutate({ taskId: task._id, toStateId: stateId, note: '', silent: true });
  };

  if (projectQ.isLoading) return <ProjectDetailPageSkeleton />;

  return (
    <div>
      <PageHeader
        title={project ? `${project.key} · ${project.name}` : 'Project'}
        description={project?.description || 'Manage tasks, assignees, and day-wise planning.'}
        action={<div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[210px] sm:min-w-[260px]">
            <Select
              value={projectId || ''}
              onChange={(e) => {
                const nextId = e.target.value;
                if (nextId && nextId !== projectId) navigate(`/c/${companyId}/projects/${nextId}`);
              }}
            >
              {allProjects.length === 0 && <option value={projectId || ''}>{project ? `${project.key} · ${project.name}` : 'Current project'}</option>}
              {allProjects.map((p) => (
                <option key={p._id} value={p._id}>{p.key ? `${p.key} · ${p.name}` : p.name}</option>
              ))}
            </Select>
          </div>
          {canEditProject && <Button variant="secondary" onClick={() => {
            setProjectForm({
              name: project?.name || '',
              key: project?.key || '',
              description: project?.description || '',
              status: project?.status || 'ACTIVE',
              startDate: project?.startDate ? String(project.startDate).slice(0, 10) : '',
              endDate: project?.endDate ? String(project.endDate).slice(0, 10) : '',
            });
            setEditProjectOpen(true);
          }}>Edit project</Button>}
          {canManageProjectMembers && <Button variant="secondary" onClick={() => setMemberOpen(true)}>Add project member</Button>}
          {canCreateTask && <Button variant="secondary" onClick={() => navigate(`/c/${companyId}/projects/${projectId}/bulk-create`)}>Bulk create tasks</Button>}
          {canDeleteProject && <Button variant="danger" onClick={() => { setDeleteConfirmText(''); setDeleteProjectOpen(true); }}>Delete project</Button>}
        </div>}
      />

      <Card className="p-4 mb-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label="Filter by planned date">
            <DatePicker value={filters.plannedDate} onChange={(e) => setFilters({ ...filters, plannedDate: e.target.value })} placeholder="Filter by planned date" />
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
          <Badge key={m._id} className="bg-slate-100 text-slate-700 border-slate-300">{m.userId?.name} ({m.projectRole.toLowerCase()})</Badge>
        ))}
        {!projectMembers.length && <span className="text-sm text-slate-500">No project members yet.</span>}
      </div>

      {tasksQ.isLoading ? <ProjectBoardSkeleton /> : tasks.length === 0 ? (
        <EmptyState title="No tasks found" description={canCreateTask ? "Create a task or adjust filters." : "No tasks found for the selected filters."} action={canCreateTask ? <Button onClick={() => setOpen(true)}>Create task</Button> : null} />
      ) : (
        <div className="grid gap-4 xl:grid-cols-4 lg:grid-cols-2">
          {grouped.map(({ state, tasks: list }) => {
            const isOver = String(dragOverStateId) === String(state._id);
            return (
              <div
                key={state._id}
                onDragOver={(e) => {
                  const isFile = Array.from(e.dataTransfer?.types || []).includes('Files');
                  if (isFile && !dragTaskId) return; // let card handle file drops
                  e.preventDefault();
                  setDragOverStateId(state._id);
                }}
                onDragLeave={() => { if (String(dragOverStateId) === String(state._id)) setDragOverStateId(null); }}
                onDrop={(e) => {
                  const isFile = Array.from(e.dataTransfer?.types || []).includes('Files');
                  if (isFile && !dragTaskId) return; // file drop handled by task card
                  e.preventDefault();
                  handleDropOnState(state._id);
                }}
                className={`rounded-2xl border backdrop-blur-md p-3 min-h-[220px] transition-all duration-200 ${isOver && dragTaskId ? 'bg-blue-100/40 border-blue-300/70 shadow-[0_10px_30px_rgba(59,130,246,0.12)] scale-[1.01]' : 'bg-white/20 border-white/50'}`}
              >
                <div className="sticky top-3 z-10 -mx-1 mb-3 flex items-center justify-between rounded-xl border border-white/50 bg-white/55 px-3 py-2 shadow-[0_6px_16px_rgba(15,23,42,0.06)] backdrop-blur-xl">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: state.color || '#64748b' }} />
                    <h3 className="text-sm font-semibold text-slate-800 truncate">{state.name}</h3>
                    <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-medium text-slate-600 border border-white/60">{list.length}</span>
                  </div>
                  {canCreateTask && (
                    <button
                      type="button"
                      title={`Create task in ${state.name}`}
                      aria-label={`Create task in ${state.name}`}
                      onClick={() => {
                        setEditingTaskId(null);
                        setForm({ title: '', description: '', priority: 'MEDIUM', stateId: state._id, assignees: [], plannedDate: '', dueDate: '', attachments: [] });
                        setOpen(true);
                      }}
                      className="ml-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/70 bg-white/70 text-slate-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition"
                    >
                      <span className="text-base leading-none">+</span>
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  {list.map((task) => {
                    const isDragging = String(dragTaskId) === String(task._id);
                    const isFileOver = String(fileDragOverTaskId) === String(task._id);
                    const canMove = canDragTask(task);
                    return (
                      <div
                        key={task._id}
                        draggable={canMove}
                        onDragStart={() => { setDragTaskId(task._id); }}
                        onDragEnd={() => { setDragTaskId(null); setDragOverStateId(null); }}
                        onDragEnter={(e) => {
                          const isFile = Array.from(e.dataTransfer?.types || []).includes('Files');
                          if (!isFile || dragTaskId) return;
                          e.preventDefault();
                          e.stopPropagation();
                          setFileDragOverTaskId(task._id);
                        }}
                        onDragOver={(e) => {
                          const isFile = Array.from(e.dataTransfer?.types || []).includes('Files');
                          if (!isFile || dragTaskId) return;
                          e.preventDefault();
                          e.stopPropagation();
                          e.dataTransfer.dropEffect = 'copy';
                          if (String(fileDragOverTaskId) !== String(task._id)) setFileDragOverTaskId(task._id);
                        }}
                        onDragLeave={(e) => {
                          if (String(fileDragOverTaskId) !== String(task._id)) return;
                          if (e.currentTarget.contains(e.relatedTarget)) return;
                          setFileDragOverTaskId(null);
                        }}
                        onDrop={(e) => {
                          const isFile = Array.from(e.dataTransfer?.types || []).includes('Files');
                          if (!isFile || dragTaskId) return;
                          e.preventDefault();
                          e.stopPropagation();
                          setFileDragOverTaskId(null);
                          if (!canAttachTasks) {
                            toast.error('You do not have permission to attach images to tasks');
                            return;
                          }
                          const files = Array.from(e.dataTransfer?.files || []).filter((f) => ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(f.type));
                          if (!files.length) {
                            toast.error('Drop image files (JPG, PNG, WEBP, GIF)');
                            return;
                          }
                          setImageEditor({ open: true, files, target: { type: 'task', taskId: task._id, taskTitle: task.title } });
                        }}
                        className={`group relative rounded-3xl border bg-white/35 p-4 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(59,130,246,0.12)] ${isDragging ? 'opacity-40 scale-[0.98] shadow-none' : ''} ${isFileOver ? 'border-blue-400/90 ring-2 ring-blue-300/60 bg-blue-50/45 shadow-[0_16px_36px_rgba(59,130,246,0.18)] scale-[1.01]' : 'border-white/80'} ${canMove ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
                        onClick={() => setSelectedTask(task)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-start gap-2">
                              {canMove && <GripVertical size={14} className="mt-0.5 shrink-0 text-slate-400 opacity-0 group-hover:opacity-100 transition" />}
                              <h4 className="font-medium text-slate-900 whitespace-normal break-words leading-snug">{task.title}</h4>
                            </div>
                          </div>
                          <Badge className={task.priority === 'URGENT' ? 'bg-red-100 text-red-700 border-red-200' : task.priority === 'HIGH' ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-700 border-slate-300'}>{task.priority}</Badge>
                        </div>

                        {task.description && <p className="mt-2 text-sm text-slate-600 whitespace-pre-wrap break-words">{task.description}</p>}

                        {isFileOver && (
                          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-3xl border-2 border-dashed border-blue-400/80 bg-blue-100/35 backdrop-blur-[1px]">
                            <div className="rounded-2xl border border-white/80 bg-white/80 px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm">
                              Drop image to attach
                            </div>
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div
                            className={`relative flex -space-x-2 ${task.assignees?.length ? 'cursor-pointer' : ''}`}
                            onMouseEnter={(e) => {
                              if (!task.assignees?.length) return;
                              const anchorEl = e.currentTarget;
                              setAssigneePreview((prev) => (prev?.pinned ? prev : { task, anchorEl, pinned: false }));
                            }}
                            onMouseLeave={() => setAssigneePreview((prev) => (prev?.pinned ? prev : null))}
                            onClick={(e) => {
                              if (!task.assignees?.length) return;
                              e.stopPropagation();
                              const anchorEl = e.currentTarget;
                              setAssigneePreview((prev) => (prev?.task?._id === task._id && prev?.pinned ? null : { task, anchorEl, pinned: true }));
                            }}
                          >
                            {(task.assignees || []).slice(0, 3).map((u) => (
                              <div key={u._id} className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-blue-100 text-[10px] font-semibold text-blue-700 shadow-sm">
                                {(u.name || 'U').split(' ').filter(Boolean).slice(0,2).map((p)=>p[0]).join('').toUpperCase()}
                              </div>
                            ))}
                            {(task.assignees || []).length > 3 && <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/80 border border-white text-[10px] font-semibold text-slate-600">+{task.assignees.length - 3}</div>}
                            {!task.assignees?.length && <span className="text-xs text-slate-500">Unassigned</span>}
                          </div>
                          <div className="flex flex-wrap gap-2 text-xs text-slate-500 justify-end">
                            {task.plannedDate && <span>{new Date(task.plannedDate).toLocaleDateString()}</span>}
                            {task.attachments?.length ? (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/60 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-white/90 hover:text-blue-700 transition"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const anchorEl = e.currentTarget;
                                  setAttachmentPreview((prev) => (prev?.task?._id === task._id && prev?.pinned ? null : { task, index: 0, anchorEl, pinned: true }));
                                }}
                                onMouseEnter={(e) => {
                                  const anchorEl = e.currentTarget;
                                  setAttachmentPreview((prev) => (prev?.pinned ? prev : { task, index: 0, anchorEl, pinned: false }));
                                }}
                                onMouseLeave={() => setAttachmentPreview((prev) => (prev?.pinned ? prev : null))}
                                title="View attachments"
                              >
                                <Paperclip size={12} />{task.attachments.length}
                              </button>
                            ) : null}
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all duration-200">
                          {canEditTask && (
                            <button
                              type="button"
                              onClick={(e) => openEditModal(task, e)}
                              className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-white/90"
                            >
                              <UserPlus size={12} /> Edit
                            </button>
                          )}
                          {canAttachTasks && (
                            <label
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/70 bg-white/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-white/90"
                            >
                              <ImagePlus size={12} /> Attach
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={(e) => {
                                  const files = Array.from(e.target.files || []);
                                  e.target.value = '';
                                  if (files.length) setImageEditor({ open: true, files, target: { type: 'task', taskId: task._id } });
                                }}
                              />
                            </label>
                          )}
                          {canDeleteTask && (
                            <button
                              type="button"
                              title="Delete task"
                              aria-label="Delete task"
                              onClick={(e) => { e.stopPropagation(); setConfirmDeleteTask(task); }}
                              className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200/80 bg-red-50/70 text-red-600 hover:bg-red-100/80"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {!list.length && <div className="rounded-2xl border border-dashed border-white/60 bg-white/10 px-3 py-6 text-center text-xs text-slate-500">Drop tasks here</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal title={editingTaskId ? 'Edit task' : 'Create task'} open={open} onClose={() => { setOpen(false); setEditingTaskId(null); }} wide>
        <form onSubmit={async (e) => {
          e.preventDefault();
          const payload = {};
          if (canUpdateTask || !editingTaskId) {
            payload.title = form.title;
            payload.description = form.description;
            payload.priority = form.priority;
            payload.plannedDate = form.plannedDate;
            payload.dueDate = form.dueDate;
          }
          if (!editingTaskId) payload.stateId = form.stateId;
          if (canAssignTasks) payload.assignees = form.assignees;
          if (!editingTaskId && canAttachTasks) payload.attachments = form.attachments;

          if (editingTaskId) {
            try {
              if (form.attachments?.length && canAttachTasks) {
                await addAttachmentsMut.mutateAsync({ taskId: editingTaskId, files: form.attachments });
              }
              if (Object.keys(payload).length) await updateTaskMut.mutateAsync({ taskId: editingTaskId, payload });
            } catch { /* handled by mutation */ }
          } else {
            createMut.mutate(payload);
          }
        }} className="space-y-4">
          <FormField label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required disabled={!!editingTaskId && !canUpdateTask} /></FormField>
          <FormField label="Description"><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} disabled={!!editingTaskId && !canUpdateTask} /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Priority">
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} disabled={!!editingTaskId && !canUpdateTask}>
                <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option>
              </Select>
            </FormField>
            <FormField label="State">
              <Select value={form.stateId} onChange={(e) => setForm({ ...form, stateId: e.target.value })} disabled={!!editingTaskId}>
                <option value="">Default state</option>
                {states.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </Select>
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Planned date (day-wise)"><DatePicker value={form.plannedDate} onChange={(e) => setForm({ ...form, plannedDate: e.target.value })} placeholder="Pick planned date" disabled={!!editingTaskId && !canUpdateTask} /></FormField>
            <FormField label="Due date"><DatePicker value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} placeholder="Pick due date" disabled={!!editingTaskId && !canUpdateTask} /></FormField>
          </div>
          {canAssignTasks ? (
            <FormField label="Assign members">
              <div className="rounded-3xl border border-white/[0.55] bg-white/30 p-2 max-h-40 overflow-auto space-y-1 backdrop-blur-sm">
                {projectMembers.map((m) => {
                  const id = String(m.userId?._id);
                  const checked = form.assignees.includes(id);
                  return (
                    <label key={id} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setForm((f) => ({
                            ...f,
                            assignees: e.target.checked ? [...f.assignees, id] : f.assignees.filter((x) => x !== id),
                          }));
                        }}
                      />
                      <span className="text-slate-700">{m.userId?.name} <span className="text-slate-400">({m.userId?.email})</span></span>
                    </label>
                  );
                })}
                {!projectMembers.length && <div className="px-2 py-2 text-sm text-slate-500">Add project members first.</div>}
              </div>
            </FormField>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
              You don't have permission to assign members to tasks.
            </div>
          )}
          {canAttachTasks && (
            <FormField label="Attachments (images)">
              <Input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (files.length) setImageEditor({ open: true, files, target: { type: 'form' } });
                }}
              />
              {form.attachments?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {form.attachments.map((f, i) => (
                    <div key={`${f.name}-${i}`} className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-3 py-1 text-xs text-slate-700">
                      <span className="max-w-[180px] truncate">{f.name}</span>
                      <button type="button" className="text-slate-400 hover:text-red-600" onClick={() => setForm((prev) => ({ ...prev, attachments: prev.attachments.filter((_, idx) => idx !== i) }))}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </FormField>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => { setOpen(false); setEditingTaskId(null); }}>Cancel</Button>
            <Button type="submit" disabled={createMut.isPending || updateTaskMut.isPending}>{editingTaskId ? 'Save changes' : 'Create task'}</Button>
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

      <Modal title="Edit project" open={editProjectOpen} onClose={() => setEditProjectOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const payload = {
              name: projectForm.name.trim(),
              key: projectForm.key.trim().toUpperCase(),
              description: projectForm.description,
              status: projectForm.status,
              startDate: projectForm.startDate || null,
              endDate: projectForm.endDate || null,
            };
            updateProjectMut.mutate(payload);
          }}
          className="space-y-4"
        >
          <FormField label="Project name"><Input value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} required /></FormField>
          <FormField label="Project key"><Input value={projectForm.key} onChange={(e) => setProjectForm({ ...projectForm, key: e.target.value.toUpperCase() })} required maxLength={10} /></FormField>
          <FormField label="Description"><Textarea rows={3} value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Status">
              <Select value={projectForm.status} onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })}>
                <option value="ACTIVE">ACTIVE</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </Select>
            </FormField>
            <div />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Start date"><DatePicker value={projectForm.startDate} onChange={(e) => setProjectForm({ ...projectForm, startDate: e.target.value })} placeholder="Start date" /></FormField>
            <FormField label="End date"><DatePicker value={projectForm.endDate} onChange={(e) => setProjectForm({ ...projectForm, endDate: e.target.value })} placeholder="End date" /></FormField>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditProjectOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={updateProjectMut.isPending}>Save changes</Button>
          </div>
        </form>
      </Modal>

      <Modal title="Delete project" open={deleteProjectOpen} onClose={() => { if (!deleteProjectMut.isPending) { setDeleteProjectOpen(false); setDeleteConfirmText(''); } }}>
        <div className="space-y-4">
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-800">
            <p className="font-medium">This action cannot be undone.</p>
            <p className="mt-1">Deleting this project will permanently delete the project and <b>all tasks under it</b> (including task activity/notes history).</p>
          </div>
          <div className="text-sm text-slate-700">
            To confirm, type <span className="font-semibold text-slate-900">delete this &quot;{project?.name || 'project'}&quot;</span>
          </div>
          <FormField label="Type confirmation text">
            <Input
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={`delete this "${project?.name || 'project'}"`}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => { setDeleteProjectOpen(false); setDeleteConfirmText(''); }} disabled={deleteProjectMut.isPending}>Cancel</Button>
            <Button
              variant="danger"
              disabled={deleteProjectMut.isPending || deleteConfirmText.trim().toLowerCase() !== `delete this "${(project?.name || '').trim().toLowerCase()}"`}
              onClick={() => deleteProjectMut.mutate()}
            >
              {deleteProjectMut.isPending ? 'Deleting...' : 'Delete project'}
            </Button>
          </div>
        </div>
      </Modal>


      <Modal title={selectedTask?.title || 'Task'} open={!!selectedTask} onClose={() => { setSelectedTask(null); setNote(''); }} wide>
        {taskDetailQ.isLoading ? <TaskDetailSkeleton /> : taskDetail && (
          <div className="space-y-4">
            {(() => {
              const task = taskDetail.task;
              const taskStateId = task?.stateId ? String(task.stateId._id || task.stateId) : '';
              const canChangeThisTask = canManageStatusOf(task);
              const canNoteThisTask = canNoteOn(task);
              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      <Badge color={task?.stateId?.color}>{task?.stateId?.name}</Badge>
                      <Badge>{task?.priority}</Badge>
                      {task?.plannedDate && <Badge>Planned: {new Date(task.plannedDate).toLocaleDateString()}</Badge>}
                    </div>
                    {canEditTask && (
                      <Button variant="secondary" className="h-9 px-4 py-0 text-xs" onClick={() => openEditModal(task)}>Edit</Button>
                    )}
                  </div>

                  <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
                    <FormField label="Title"><Input value={task?.title || ''} disabled /></FormField>
                    <FormField label="Description"><Textarea rows={3} value={task?.description || ''} disabled /></FormField>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField label="Priority">
                        <Select value={task?.priority || 'MEDIUM'} disabled>
                          <option value="LOW">Low</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="HIGH">High</option>
                          <option value="URGENT">Urgent</option>
                        </Select>
                      </FormField>
                      <FormField label="State">
                        <Select
                          value={taskStateId}
                          disabled={!canChangeThisTask}
                          onChange={(e) => {
                            const toStateId = e.target.value;
                            if (toStateId && toStateId !== taskStateId) {
                              changeStateMut.mutate({ taskId: task?._id, toStateId, note, showToast: true });
                            }
                          }}
                        >
                          <option value="">Default state</option>
                          {states.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                        </Select>
                        {!canChangeThisTask && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            {canChangeState ? 'You can only change the status of tasks assigned to you.' : 'You do not have permission to change task status.'}
                          </p>
                        )}
                      </FormField>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField label="Planned date (day-wise)"><DatePicker value={task?.plannedDate || ''} disabled placeholder="Pick planned date" /></FormField>
                      <FormField label="Due date"><DatePicker value={task?.dueDate || ''} disabled placeholder="Pick due date" /></FormField>
                    </div>
                    <FormField label="Assign members">
                      {canAssignTasks ? (
                        <div className="rounded-3xl border border-white/[0.55] bg-white/30 p-2 max-h-40 overflow-auto space-y-1 backdrop-blur-sm">
                          {projectMembers.map((m) => {
                            const id = String(m.userId?._id);
                            const checked = (task?.assignees || []).some((u) => String(u?._id || u) === id);
                            return (
                              <label key={id} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50">
                                <input type="checkbox" checked={checked} disabled />
                                <span className="text-slate-700">{m.userId?.name} <span className="text-slate-400">({m.userId?.email})</span></span>
                              </label>
                            );
                          })}
                          {!projectMembers?.length && <div className="px-2 py-2 text-sm text-slate-500">Add project members first.</div>}
                        </div>
                      ) : (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">You don't have permission to assign members to tasks.</div>
                      )}
                    </FormField>
                    {task?.attachments?.length > 0 && (
                      <FormField label="Attachments">
                        <div className="flex flex-wrap gap-3">
                          {task.attachments.map((a) => {
                            const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');
                            const src = a.url?.startsWith('http') ? a.url : `${base}${a.url}`;
                            return (
                              <a key={a._id || a.url} href={src} target="_blank" rel="noreferrer" className="block">
                                <img src={src} alt={a.filename} className="h-20 w-20 rounded-xl object-cover border border-white/70 bg-white/50" />
                              </a>
                            );
                          })}
                        </div>
                      </FormField>
                    )}
                    <FormField label="Add note">
                      <Textarea
                        rows={3}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={canNoteThisTask ? 'Add a note for this task...' : 'You can only add notes to tasks assigned to you.'}
                        disabled={!canNoteThisTask}
                      />
                      {!canNoteThisTask && (
                        <p className="mt-1 text-[11px] text-slate-500">
                          {canComment ? 'This task is view-only for you. Notes are limited to tasks assigned to you.' : 'You do not have permission to add notes.'}
                        </p>
                      )}
                    </FormField>
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" onClick={() => { setSelectedTask(null); setNote(''); }}>Close</Button>
                      <Button
                        variant="secondary"
                        onClick={() => note.trim() && addNoteMut.mutate({ taskId: task?._id, note })}
                        disabled={!note.trim() || addNoteMut.isPending || !canNoteThisTask}
                      >
                        {addNoteMut.isPending ? 'Adding...' : 'Add note'}
                      </Button>
                    </div>
                  </form>

                  <FormField label="Activity">
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {(taskDetail.activity || []).map((a) => (
                        <div key={a._id} className="rounded-2xl border border-white/60 bg-white/30 p-3 text-sm">
                          <div className="flex items-start justify-between gap-3">
                            <span className="font-medium text-slate-800 break-words">{a.actorId?.name || 'User'}</span>
                            <span className="text-[11px] text-slate-500 whitespace-nowrap">{new Date(a.createdAt).toLocaleString()}</span>
                          </div>
                          <div className="mt-1 text-slate-600">
                            {a.type === 'STATE_CHANGED' ? `Changed state from ${a.fromStateId?.name || '-'} to ${a.toStateId?.name || '-'}` : a.type.replace('_', ' ').toLowerCase()}
                          </div>
                          {a.note && <div className="mt-2 text-slate-700 whitespace-pre-wrap break-words">{a.note}</div>}
                        </div>
                      ))}
                      {!taskDetail.activity?.length && <div className="text-sm text-slate-500">No activity yet.</div>}
                    </div>
                  </FormField>
                </>
              );
            })()}
          </div>
        )}
      </Modal>

      <Modal title="Delete task" open={!!confirmDeleteTask} onClose={() => { if (!deleteTaskMut.isPending) setConfirmDeleteTask(null); }}>
        <div className="space-y-4">
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-800">
            <p className="font-medium">Delete this task?</p>
            <p className="mt-1">
              {confirmDeleteTask ? <>This will permanently delete <b>{confirmDeleteTask.title}</b> and its activity/notes.</> : 'This action cannot be undone.'}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmDeleteTask(null)} disabled={deleteTaskMut.isPending}>Cancel</Button>
            <Button variant="danger" disabled={deleteTaskMut.isPending} onClick={() => confirmDeleteTask && deleteTaskMut.mutate(confirmDeleteTask._id)}>
              {deleteTaskMut.isPending ? 'Deleting...' : 'Delete task'}
            </Button>
          </div>
        </div>
      </Modal>

      <ImageEditorModal
        open={imageEditor.open}
        files={imageEditor.files}
        title={imageEditor.target?.type === 'task' && imageEditor.target?.taskTitle ? `Edit image before attaching to "${imageEditor.target.taskTitle}"` : 'Edit image before upload'}
        onClose={() => setImageEditor({ open: false, files: [], target: null })}
        onConfirm={async (editedFiles) => {
          const target = imageEditor.target;
          if (!editedFiles?.length || !target) {
            setImageEditor({ open: false, files: [], target: null });
            return;
          }
          if (target.type === 'task' && target.taskId) {
            try {
              await addAttachmentsMut.mutateAsync({ taskId: target.taskId, files: editedFiles });
              setImageEditor({ open: false, files: [], target: null });
            } catch {
              // keep editor open so user can retry
            }
          } else if (target.type === 'form') {
            setForm((prev) => ({ ...prev, attachments: [...(prev.attachments || []), ...editedFiles] }));
            setImageEditor({ open: false, files: [], target: null });
          } else {
            setImageEditor({ open: false, files: [], target: null });
          }
        }}
      />

      {assigneePreview && (() => {
        const t = assigneePreview.task;
        const names = (t?.assignees || []);
        if (!names.length) return null;
        const panelW = 280;
        const { side, top, left, width, maxHeight } = getAnchoredPanelPosition({
          anchorEl: assigneePreview.anchorEl,
          panelWidth: panelW,
          panelHeight: assigneePanelHeight,
        });
        return (
          <div className="fixed inset-0 z-[60]" style={{ pointerEvents: 'none' }}>
            {assigneePreview.pinned && (
              <div className="absolute inset-0" style={{ pointerEvents: 'auto', background: 'transparent' }} onClick={() => setAssigneePreview(null)} />
            )}
            <div
              ref={assigneePanelRef}
              className="absolute"
              style={{ top, left, width, maxHeight, overflowY: 'auto', pointerEvents: 'auto' }}
              onMouseEnter={() => setAssigneePreview((p) => p ? { ...p } : p)}
              onMouseLeave={() => setAssigneePreview((p) => (p?.pinned ? p : null))}
            >
              <div className={`relative rounded-2xl border border-white/70 bg-white/80 shadow-[0_20px_50px_rgba(15,23,42,0.18)] backdrop-blur-2xl p-3 origin-top ${side === 'right' ? 'animate-[previewInRight_.18s_ease-out]' : 'animate-[previewInLeft_.18s_ease-out]'}`}>
                <div className={`absolute top-5 ${side === 'right' ? '-left-2' : '-right-2'} h-4 w-4 rotate-45 border border-white/70 bg-white/80 ${side === 'right' ? 'border-r-0 border-t-0' : 'border-l-0 border-b-0'}`} />
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 truncate">Assigned members</div>
                    <div className="text-[11px] text-slate-500 truncate">{t?.title || 'Task'} · {names.length} member{names.length === 1 ? '' : 's'}</div>
                  </div>
                  <button type="button" className="rounded-lg p-1 text-slate-500 hover:bg-white/70" onClick={() => setAssigneePreview(null)}>
                    <X size={14} />
                  </button>
                </div>
                <div className="space-y-1.5 max-h-[240px] overflow-auto pr-1">
                  {names.map((u) => (
                    <div key={u._id} className="flex items-center gap-2 rounded-xl border border-white/70 bg-white/55 px-2.5 py-1.5">
                      <div className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[9px] font-semibold text-blue-700">
                        {(u.name || 'U').split(' ').filter(Boolean).slice(0,2).map((p)=>p[0]).join('').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-slate-700 truncate">{u.name || 'User'}</div>
                        {u.email && <div className="text-[10px] text-slate-400 truncate">{u.email}</div>}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-2 text-[10px] text-slate-400">{assigneePreview.pinned ? 'Click outside to close' : 'Hover preview · click to pin'}</div>
              </div>
            </div>
          </div>
        );
      })()}

      {attachmentPreview && (() => {
        const atts = attachmentPreview.task?.attachments || [];
        const idx = Math.min(attachmentPreview.index || 0, Math.max(0, atts.length - 1));
        const att = atts[idx];
        if (!att) return null;
        const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');
        const src = att.url?.startsWith('http') ? att.url : `${base}${att.url}`;
        const panelW = 340;
        const { side, top, left, width, maxHeight } = getAnchoredPanelPosition({
          anchorEl: attachmentPreview.anchorEl,
          panelWidth: panelW,
          panelHeight: attachmentPanelHeight,
        });

        return (
          <div className="fixed inset-0 z-[60]" style={{ pointerEvents: 'none' }}>
            {attachmentPreview.pinned && (
              <div
                className="absolute inset-0"
                style={{ pointerEvents: 'auto', background: 'transparent' }}
                onClick={() => setAttachmentPreview(null)}
              />
            )}
            <div
              ref={attachmentPanelRef}
              className="absolute"
              style={{ top, left, width, maxHeight, overflowY: 'auto', pointerEvents: 'auto' }}
              onMouseEnter={() => setAttachmentPreview((p) => p ? { ...p } : p)}
              onMouseLeave={() => setAttachmentPreview((p) => (p?.pinned ? p : null))}
            >
              <div className={`relative rounded-2xl border border-white/70 bg-white/80 shadow-[0_20px_50px_rgba(15,23,42,0.18)] backdrop-blur-2xl p-3 origin-top ${side === 'right' ? 'animate-[previewInRight_.18s_ease-out]' : 'animate-[previewInLeft_.18s_ease-out]'}`}>
                <div className={`absolute top-6 ${side === 'right' ? '-left-2' : '-right-2'} h-4 w-4 rotate-45 border border-white/70 bg-white/80 ${side === 'right' ? 'border-r-0 border-t-0' : 'border-l-0 border-b-0'}`} />
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 truncate">{attachmentPreview.task?.title || 'Task attachments'}</div>
                    <div className="text-[11px] text-slate-500 truncate">{att.filename || 'Attachment'}{atts.length > 1 ? ` · ${idx + 1}/${atts.length}` : ''}</div>
                  </div>
                  <button type="button" className="rounded-lg p-1 text-slate-500 hover:bg-white/70" onClick={() => setAttachmentPreview(null)}>
                    <X size={14} />
                  </button>
                </div>

                <div className="overflow-hidden rounded-xl border border-white/70 bg-slate-50/60">
                  <img
                    src={src}
                    alt={att.filename || 'attachment'}
                    className="max-h-[320px] w-full object-contain bg-slate-100/60"
                    draggable={false}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {atts.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/70 bg-white/70 text-slate-600 hover:bg-white disabled:opacity-40"
                          onClick={() => setAttachmentPreview((p) => p ? { ...p, index: (idx - 1 + atts.length) % atts.length, pinned: true } : p)}
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/70 bg-white/70 text-slate-600 hover:bg-white disabled:opacity-40"
                          onClick={() => setAttachmentPreview((p) => p ? { ...p, index: (idx + 1) % atts.length, pinned: true } : p)}
                        >
                          <ChevronRight size={14} />
                        </button>
                      </>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400">{attachmentPreview.pinned ? 'Click outside to close' : 'Hover preview · click icon to pin'}</span>
                </div>
              </div>
            </div>
            <style>{`
              @keyframes previewInRight { from { opacity: 0; transform: translateX(-8px) scale(.96); } to { opacity: 1; transform: translateX(0) scale(1); } }
              @keyframes previewInLeft { from { opacity: 0; transform: translateX(8px) scale(.96); } to { opacity: 1; transform: translateX(0) scale(1); } }
            `}</style>
          </div>
        );
      })()}
    </div>
  );
}
