const POSTING_LIST_PATH = /^\/postings\/?$/

export const jobsRedirect = (url: URL) => (POSTING_LIST_PATH.test(url.pathname) ? Response.redirect(new URL(`/jobs${url.search}`, url).href, 301) : null)
