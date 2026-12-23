import { Link } from 'react-router-dom';
import { useSend } from '../auth/useSend';
import type { AppNotification } from '../types/api';
import { announceNotificationsChanged, notificationPath } from './notifications';

// Marks one as read. A failure leaves it unread, which the person can see.
export function useMarkRead() {
  const send = useSend();
  return async (id: string) => {
    try {
      await send(`/notifications/${id}/read`);
      announceNotificationsChanged();
    } catch (failure) {
      console.error('Could not mark the notification as read:', failure);
    }
  };
}

export function NotificationItem({ item, onOpen }: { item: AppNotification; onOpen?: () => void }) {
  const markRead = useMarkRead();
  const unread = item.readAt === null;
  return (
    <Link
      to={notificationPath(item)}
      onClick={() => {
        if (unread) void markRead(item.id);
        onOpen?.();
      }}
      className={`block px-4 py-3 hover:bg-brand-50 ${unread ? 'bg-brand-50' : ''}`}
    >
      <span className={`block text-brand-900 ${unread ? 'font-semibold' : ''}`}>
        {unread ? <span className="sr-only">Unread: </span> : null}
        {item.title}
      </span>
      <span className="block text-sm text-ink">{item.message}</span>
      <span className="block text-sm text-ink-muted">{new Date(item.createdAt).toLocaleString()}</span>
    </Link>
  );
}
