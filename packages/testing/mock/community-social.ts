import type { Comment, Offer, Post, UserLink } from '@push/api-client'
import { COMPANY_BRAND, asCareers, asStrings, commentThreads, companyMe, employerPersona, feed, hubProfiles, json, links, listings, meProfile, myPosts, postById, present, profileById, readJson, routeTail, sentComment, sentOffers, sentPost, signedOf, slicePage, socialFlags, splitParam, withFlags, setSentOffers, setFeed, setLinks, setMeProfile } from './core'

const ownProfile = <T extends object>(profile: T) => ({ verifiedCompany: null, ...profile, following: false, offered: false, blocked: false })

export const handleSocial = async (method: string, url: URL, pathname: string, input: RequestInfo | URL, init?: RequestInit) => {
  const tail = routeTail(pathname)
  if (method === 'GET' && tail === '/profiles') {
    const categories = splitParam(url, 'category')
    const items = hubProfiles
      .filter((item) => categories.length === 0 || (item.jobCategory !== null && categories.includes(item.jobCategory)))
      .map(withFlags)
    return json(200, slicePage(url, items.map(({ following: _following, offered: _offered, ...card }) => card), (item) => item.userId))
  }
  const offerCreate = tail.match(/^\/profiles\/([^/]+)\/offer$/)
  if (offerCreate && method === 'POST') {
    const id = offerCreate[1] ?? ''
    const payload = await readJson(input, init)
    const created: Offer = {
      id: `offer-${Date.now()}`,
      sender: { id: 'u1', displayName: meProfile.displayName, avatarUrl: null, companyName: null, headline: meProfile.headline },
      recipient: { id, displayName: profileById(id).displayName, avatarUrl: null, companyName: null, headline: profileById(id).headline },
      message: String(payload.message ?? ''),
      posting: null,
      status: 'SENT',
      readAt: null,
      createdAt: new Date().toISOString(),
    }
    setSentOffers([created, ...sentOffers])
    const flag = socialFlags.get(id) ?? { following: false, offered: false }
    socialFlags.set(id, { ...flag, offered: true })
    return json(200, { data: created })
  }
  const followMatch = tail.match(/^\/users\/([^/]+)\/follow$/)
  if (followMatch && (method === 'POST' || method === 'DELETE')) {
    const id = followMatch[1] ?? ''
    const flag = socialFlags.get(id) ?? { following: false, offered: false }
    socialFlags.set(id, { ...flag, following: method === 'POST' })
    return new Response(null, { status: 204 })
  }
  if (method === 'GET' && tail === '/posts') {
    const category = url.searchParams.get('category')
    const items = feed.filter((item) => !category || item.category === category)
    return json(200, slicePage(url, items.map(sentPost), (item) => item.id, false))
  }
  if (method === 'POST' && tail === '/posts') {
    const payload = await readJson(input, init)
    const keys = asStrings(payload.imageKeys) ?? []
    const created: Post = {
      id: `post-${feed.length + 1}`,
      author: employerPersona()
        ? { id: 'u1', displayName: COMPANY_BRAND, avatarUrl: null, employer: true, companyName: COMPANY_BRAND }
        : { id: 'u1', displayName: '김서준', avatarUrl: null },
      category: (typeof payload.category === 'string' ? payload.category : 'work') as Post['category'],
      title: String(payload.title ?? ''),
      body: String(payload.body ?? ''),
      imageUrls: keys.map((key) => `/api/v1/uploads/images/${key}`),
      commentCount: 0,
      viewCount: 0,
      createdAt: new Date().toISOString(),
    }
    setFeed([created, ...feed])
    return json(200, { data: created })
  }
  const commentsMatch = tail.match(/^\/posts\/([^/]+)\/comments$/)
  if (commentsMatch) {
    const postId = commentsMatch[1] ?? ''
    const postItem = postById(postId)
    if (!postItem) return json(404, { error: { code: 'NOT_FOUND', message: '글을 찾지 못했어요' } })
    if (method === 'GET') {
      return json(200, slicePage(url, (commentThreads.get(postId) ?? []).map(sentComment), (item) => item.id, false))
    }
    if (method === 'POST') {
      const payload = await readJson(input, init)
      const company = companyMe()
      const author: Comment['author'] =
        employerPersona() && company
          ? { id: 'u1', displayName: COMPANY_BRAND, avatarUrl: null, employer: true, companyName: COMPANY_BRAND }
          : employerPersona()
            ? { id: 'u1', displayName: '새 담당자', avatarUrl: null, employer: true, companyName: null }
            : { id: 'u1', displayName: '김서준', avatarUrl: null }
      const comment: Comment = {
        id: `c-${Date.now()}`,
        author,
        body: String(payload.body ?? ''),
        parentId: typeof payload.parentId === 'string' ? payload.parentId : null,
        createdAt: new Date().toISOString(),
      }
      const list = commentThreads.get(postId) ?? []
      list.push(comment)
      commentThreads.set(postId, list)
      postItem.commentCount += 1
      return json(200, { data: comment })
    }
  }
  const commentMatch = tail.match(/^\/posts\/([^/]+)\/comments\/([^/]+)$/)
  if (commentMatch && method === 'PATCH') {
    const payload = await readJson(input, init)
    const comment = (commentThreads.get(commentMatch[1] ?? '') ?? []).find((item) => item.id === commentMatch[2])
    if (!comment) return json(404, { error: { code: 'NOT_FOUND', message: '댓글을 찾지 못했어요' } })
    Object.assign(comment, { body: String(payload.body ?? comment.body), editedAt: new Date().toISOString() })
    return json(200, { data: comment })
  }
  if (commentMatch && method === 'DELETE') {
    const postId = commentMatch[1] ?? ''
    const list = commentThreads.get(postId) ?? []
    const comment = list.find((item) => item.id === commentMatch[2])
    if (!comment) return json(404, { error: { code: 'NOT_FOUND', message: '댓글을 찾지 못했어요' } })
    const replied = list.some((item) => item.parentId === comment.id)
    commentThreads.set(
      postId,
      replied
        ? list.map((item) => (item === comment ? { ...item, body: '삭제된 댓글이에요', deleted: true } : item))
        : list.filter((item) => item !== comment),
    )
    const postItem = postById(postId)
    if (postItem) postItem.commentCount -= 1
    return new Response(null, { status: 204 })
  }
  const postMatch = tail.match(/^\/posts\/([^/]+)$/)
  if (postMatch && method === 'PATCH') {
    const payload = await readJson(input, init)
    const postItem = postById(postMatch[1] ?? '')
    if (!postItem) return json(404, { error: { code: 'NOT_FOUND', message: '글을 찾지 못했어요' } })
    const keys = asStrings(payload.imageKeys)
    delete payload.imageKeys
    Object.assign(postItem, payload, keys ? { imageUrls: keys.map((key) => `/api/v1/uploads/images/${key}`) } : {}, { editedAt: new Date().toISOString() })
    return json(200, { data: postItem })
  }
  if (postMatch && method === 'DELETE') {
    setFeed(feed.filter((item) => item.id !== postMatch[1]))
    commentThreads.delete(postMatch[1] ?? '')
    return new Response(null, { status: 204 })
  }
  if (postMatch && method === 'GET') {
    const postItem = postById(postMatch[1] ?? '')
    return postItem ? json(200, { data: sentPost(postItem) }) : json(404, { error: { code: 'NOT_FOUND', message: '글을 찾지 못했어요' } })
  }
  if (tail === '/me/profile' && method === 'GET') return json(200, { data: ownProfile(meProfile) })
  if (tail === '/me/profile' && method === 'PATCH') {
    const payload = await readJson(input, init)
    if (payload.expectedUpdatedAt != null && payload.expectedUpdatedAt !== meProfile.updatedAt)
      return json(409, { error: { code: 'PROFILE_CHANGED', message: 'the profile changed since it was read' } })
    const careers = asCareers(payload.careers)
    const skills = asStrings(payload.skills)
    setMeProfile({
      ...meProfile,
      displayName: typeof payload.displayName === 'string' ? payload.displayName : meProfile.displayName,
      headline: typeof payload.headline === 'string' ? payload.headline : meProfile.headline,
      intro: typeof payload.intro === 'string' ? payload.intro : meProfile.intro,
      careers: careers ?? meProfile.careers,
      skills: skills ?? meProfile.skills,
      updatedAt: new Date().toISOString(),
    })
    return json(200, { data: ownProfile(meProfile) })
  }
  if (method === 'GET' && tail === '/me/links') {
    const kind = url.searchParams.get('kind')
    const data = links.filter((item) => !kind || item.kind === kind)
    return json(200, slicePage(url, data, (item) => item.id, false))
  }
  if (method === 'POST' && tail === '/me/links') {
    const payload = await readJson(input, init)
    const same = links.find((item) => item.url === payload.url)
    if (same) return json(200, { data: same })
    const created: UserLink = {
      id: `l-${links.length + 1}`,
      kind: (typeof payload.kind === 'string' ? payload.kind : 'other') as UserLink['kind'],
      url: String(payload.url ?? ''),
      title: String(payload.title ?? payload.url ?? ''),
      status: null,
      fitCount: 0,
      aiRead: false,
      createdAt: new Date().toISOString(),
    }
    setLinks([created, ...links])
    return json(200, { data: created })
  }
  const linkMatch = tail.match(/^\/me\/links\/([^/]+)$/)
  if (linkMatch && method === 'DELETE') {
    setLinks(links.filter((item) => item.id !== linkMatch[1]))
    return new Response(null, { status: 204 })
  }
  if (method === 'GET' && tail === '/me/bookmarks') {
    const signed = signedOf(input, init)
    return json(200, slicePage(url, listings.filter((item) => present(item, signed).bookmarked), (item) => item.id))
  }
  if (method === 'GET' && tail === '/me/follows') {
    const ids = new Set<string>()
    for (const item of hubProfiles) if (withFlags(item).following) ids.add(item.userId)
    for (const [id, flag] of socialFlags) if (flag.following) ids.add(id)
    return json(200, { data: [...ids].map((id) => profileById(id)), page: { nextCursor: null, hasMore: false, total: ids.size } })
  }
  if (method === 'GET' && tail === '/me/posts') {
    const mine = employerPersona()
      ? feed.filter((item) => item.author.employer === true)
      : [...feed.filter((item) => item.author.id === 'u1' && item.author.employer !== true), ...myPosts]
    return json(200, slicePage(url, mine.map(sentPost), (item) => item.id))
  }
  if (method === 'GET' && tail === '/me/commented-posts') {
    const commented = feed.filter((item) => (commentThreads.get(item.id) ?? []).some((comment) => comment.author.id === 'u1'))
    return json(200, slicePage(url, commented.map(sentPost), (item) => item.id))
  }
  return null
}
