import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSend } from '../auth/useSend';
import { AsyncContent } from '../components/AsyncContent';
import { Button } from '../components/Button';
import { Pagination } from '../components/Pagination';
import { TabLinks } from '../components/TabLinks';
import { useApiResource } from '../hooks/useApiResource';
import { NotificationItem, useMarkRead } from '../notifications/NotificationItem';
import { announceNotificationsChanged } from '../notifications/notifications';
import { getJson } from '../services/apiClient';
import { describeFormError } from '../services/formErrors';
import type { AppNotification, ListResponse } from '../types/api';

export function NotificationsPage() {
  const [search] = useSearchParams();
  const unread = search.get('show') === 'unread';
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold text-brand-900">Notifications</h1>
      <TabLinks
        label="Notification filter"
        tabs={[
          { to: '/notifications', label: 'All', active: !unread },
          { to: '/notifications?show=unread', label: 'Unread', active: unread }
        ]}
      />
      <NotificationList key={String(unread)} unread={unread} />
    </section>
  );
}

function NotificationList({ unread }: { unread: boolean }) {
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string>();
  const send = useSend();
  const markRead = useMarkRead();
  const list = useApiResource(
    (signal) => getJson<ListResponse<AppNotification>>(`/notifications?page=${page}&unread=${unread}`, signal),
    `${unread}:${page}`
  );

  // Reading on the unread tab shortens the list, so go back to its start.
  const refresh = () => {
    if (unread && page > 1) setPage(1);
    else list.reload();
  };
  const readAll = async () => {
    setError(undefined);
    try {
      await send('/notifications/read-all');
      announceNotificationsChanged();
      refresh();
    } catch (failure) {
      setError(describeFormError(failure));
    }
  };

  return (
    <>
      <Button onClick={() => void readAll()}>Mark all as read</Button>
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      <AsyncContent state={list.state} onRetry={list.reload} loadingLabel="Loading notifications">
        {({ data, page: pageInfo }) =>
          data.length === 0 ? (
            <p className="text-ink-muted">{unread ? 'You have read everything.' : 'No notifications yet.'}</p>
          ) : (
            <>
              <ul className="divide-y divide-brand-100 rounded-lg border border-brand-100 bg-surface">
                {data.map((item) => (
                  <li key={item.id}>
                    <NotificationItem item={item} />
                    {item.readAt === null ? (
                      <div className="px-4 pb-3">
                        <Button onClick={() => void markRead(item.id).then(refresh)}>Mark as read</Button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
              <Pagination pageInfo={pageInfo} onPageChange={setPage} />
            </>
          )
        }
      </AsyncContent>
    </>
  );
}
