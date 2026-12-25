import { handleCompany } from './community-company'
import { handleInbox } from './community-inbox'
import { handleLibrary } from './community-library'
import { handleSocial } from './community-social'

export const handleCommunity = async (method: string, url: URL, pathname: string, input: RequestInfo | URL, init?: RequestInit) =>
  (await handleLibrary(method, url, pathname, input, init)) ??
  (await handleSocial(method, url, pathname, input, init)) ??
  (await handleInbox(method, url, pathname, input, init)) ??
  (await handleCompany(method, url, pathname, input, init))
