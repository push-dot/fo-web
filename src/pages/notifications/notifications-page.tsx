import { useHasUnread, NOTIFICATION_READ_FAILED, useNotifications, NOTIFICATION_EMPTY, NOTIFICATION_ERROR, NOTIFICATION_NOTE, NOTIFICATION_READ_ALL, NOTIFICATION_TITLE, NoticeRow, useNoticeActions } from '../../features/notifications'
import StateBlock from '../../shared/ui/state-block'
import ErrorState from '../../shared/ui/error-state'
import Skeleton from '../../shared/ui/skeleton'
import NearEnd from '../../shared/ui/near-end'
import Toast, { useToast } from '../../shared/ui/toast'

const NotificationsPage = () => {
  const query = useNotifications()
  const { read, open, stays } = useNoticeActions()
  const items = query.data?.data ?? []
  const unread = useHasUnread(items)
  const { message, tone, show } = useToast()
  return (
    <main className="page">
      <header className="head social-head">
        <h1 className="h1">{NOTIFICATION_TITLE}</h1>
        <button type="button" className="text-link" disabled={read.isPending || !unread} onClick={() => read.mutate('all', { onError: () => show(NOTIFICATION_READ_FAILED, { tone: 'err' }) })}>
          {NOTIFICATION_READ_ALL}
        </button>
      </header>
      {query.isLoading ? <Skeleton rows={5} /> : null}
      {query.isError && items.length === 0 ? <ErrorState title={NOTIFICATION_ERROR} onRetry={() => void query.refetch()} /> : null}
      {!query.isLoading && items.length === 0 && !query.isError ? <StateBlock icon="bell" title={NOTIFICATION_EMPTY} /> : null}
      {items.length > 0 ? (
        <div className="notice-list">
          {items.map((notice) => (
            <NoticeRow key={notice.id} notice={notice} stays={stays(notice)} onOpen={(next) => void open(next)} />
          ))}
        </div>
      ) : null}
      <NearEnd hasMore={query.hasNextPage} loaded={items.length} failed={query.isFetchNextPageError} errorTitle={NOTIFICATION_ERROR} onMore={() => void query.fetchNextPage({ cancelRefetch: false })} />
      <p className="c1 t3">{NOTIFICATION_NOTE}</p>
      <Toast message={message} tone={tone} />
    </main>
  )
}

export default NotificationsPage
