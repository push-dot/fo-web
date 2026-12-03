import { Outlet, ScrollRestoration } from 'react-router-dom'
import { useRouteMeta } from '../shared/seo'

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
