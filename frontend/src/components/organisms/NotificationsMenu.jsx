import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  BellOff,
  CheckCheck,
  ClipboardList,
  UserPlus,
  RefreshCw,
  MessageSquare,
  Paperclip,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { notificationsApi } from '../../api/notifications.api.js';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { cn } from '../../utils/cn.js';
import { Skeleton } from '../atoms/Skeleton.jsx';

const ICONS = {
  TASK_ASSIGNED: UserPlus,
  TASK_CREATED: ClipboardList,
  TASK_UPDATED: RefreshCw,
  TASK_STATE_CHANGED: RefreshCw,
  TASK_NOTE_ADDED: MessageSquare,
  TASK_ATTACHMENT_ADDED: Paperclip,
  TASK_DELETED: Trash2,
};

const ICON_TONES = {
  TASK_ASSIGNED: 'bg-blue-100 text-blue-600',
  TASK_CREATED: 'bg-sky-100 text-sky-600',
  TASK_UPDATED: 'bg-indigo-100 text-indigo-600',
  TASK_STATE_CHANGED: 'bg-violet-100 text-violet-600',
  TASK_NOTE_ADDED: 'bg-amber-100 text-amber-600',
  TASK_ATTACHMENT_ADDED: 'bg-emerald-100 text-emerald-600',
  TASK_DELETED: 'bg-rose-100 text-rose-600',
};

const timeAgo = (value) => {
  if (!value) return '';
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
};

export function NotificationsMenu() {
  const { activeCompanyId, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const notificationsQ = useQuery({
    queryKey: ['notifications', activeCompanyId],
    queryFn: () => notificationsApi.list(activeCompanyId, { limit: 20 }),
    enabled: !!activeCompanyId && !isSuperAdmin,
    refetchInterval: 20000,
    refetchOnWindowFocus: true,
  });

  const markReadMut = useMutation({
    mutationFn: (notificationId) => notificationsApi.markRead(activeCompanyId, notificationId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications', activeCompanyId] }),
  });

  const markAllMut = useMutation({
    mutationFn: () => notificationsApi.markAllRead(activeCompanyId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications', activeCompanyId] }),
    onError: (error) => toast.error(error?.response?.data?.message || 'Could not mark notifications as read'),
  });

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (isSuperAdmin || !activeCompanyId) return null;

  const items = notificationsQ.data?.data?.items || [];
  const unreadCount = notificationsQ.data?.data?.unreadCount || 0;

  const openNotification = (notification) => {
    if (!notification.readAt) markReadMut.mutate(notification._id);
    setOpen(false);

    const projectId = notification.projectId?._id || notification.projectId;
    if (!projectId) return;
    const taskId = notification.taskId?._id || notification.taskId;
    const focus = taskId && notification.type !== 'TASK_DELETED' ? `?task=${taskId}` : '';
    navigate(`/c/${activeCompanyId}/projects/${projectId}${focus}`);
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'relative flex h-10 w-10 items-center justify-center rounded-2xl border transition',
          open
            ? 'border-white/70 bg-white/70 text-blue-700'
            : 'border-white/40 bg-white/30 text-slate-600 hover:bg-white/60 hover:text-slate-900'
        )}
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-haspopup="true"
        aria-expanded={open}
        title="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <>
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold text-white shadow">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
            <span className="absolute -right-1 -top-1 h-5 min-w-5 animate-ping rounded-full bg-blue-400/40" />
          </>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-white/70 bg-white/85 shadow-[0_24px_60px_rgba(15,23,42,0.18)] backdrop-blur-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-white/60 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">Notifications</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllMut.mutate()}
                disabled={markAllMut.isPending}
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
              >
                <CheckCheck size={13} />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[min(26rem,65vh)] overflow-y-auto">
            {notificationsQ.isLoading ? (
              <div className="divide-y divide-white/50">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="flex items-start gap-3 px-4 py-3">
                    <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-2.5 w-16" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                  <BellOff size={20} />
                </div>
                <p className="mt-3 text-sm font-medium text-slate-800">You're all caught up</p>
                <p className="mt-1 text-xs text-slate-500">
                  Task assignments and team updates will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/50">
                {items.map((notification) => {
                  const Icon = ICONS[notification.type] || Bell;
                  const tone = ICON_TONES[notification.type] || 'bg-slate-100 text-slate-600';
                  return (
                    <button
                      key={notification._id}
                      type="button"
                      onClick={() => openNotification(notification)}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-white/70',
                        !notification.readAt && 'bg-blue-50/60'
                      )}
                    >
                      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', tone)}>
                        <Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-sm font-medium leading-snug text-slate-900">{notification.title}</span>
                          {!notification.readAt && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" />}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">{notification.message}</span>
                        <span className="mt-1 block text-[11px] text-slate-400">
                          {timeAgo(notification.createdAt)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
