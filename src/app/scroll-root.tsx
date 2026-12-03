import { Outlet, ScrollRestoration } from 'react-router-dom'
import { useRouteMeta } from '../shared/seo/use-page-meta'

const ScrollRoot = () => {
  useRouteMeta()
  return (
    <>
      <ScrollRestoration />
      <Outlet />
    </>
  )
}

export default ScrollRoot
