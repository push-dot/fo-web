import { useBookmarks } from '../api/hooks'
import { LOAD_FAIL } from '@web/ui/page-state'
import CardSkeletons from '@web/ui/card-skeletons'
import StateBlock from '@web/ui/state-block'
import ErrorState from '@web/ui/error-state'
import PostingCard from './posting-card'
import { ACTIVITY_LOAD_ERROR } from '@web/ui/constants'
import { listTotal } from '@web/core/utils/format'
import { BOOKMARK_EMPTY, BOOKMARK_EMPTY_SUB, bookmarkCount } from '../constants'
import { readFailed } from '@web/core/utils/server-reason'

const BookmarkPanel = () => {
  const query = useBookmarks()
  if (query.isLoading) return <CardSkeletons count={3} />
  if (readFailed(query) || !query.data) return <ErrorState boxed title={ACTIVITY_LOAD_ERROR} description={LOAD_FAIL.body} onRetry={() => void query.refetch()} />
  if (query.data.data.length === 0) return <StateBlock boxed icon="bookmark" title={BOOKMARK_EMPTY} description={BOOKMARK_EMPTY_SUB} />
  return (
    <>
      <p className="b2 t3 my-count">{bookmarkCount(listTotal(query.data))}</p>
      <div className="my-bookmarks">
        {query.data.data.map((posting) => (
          <PostingCard key={posting.id} posting={posting} />
        ))}
      </div>
    </>
  )
}

export default BookmarkPanel
