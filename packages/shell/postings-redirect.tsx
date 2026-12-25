import { Navigate, useLocation } from 'react-router-dom'

const PostingsRedirect = () => <Navigate replace to={{ pathname: '/jobs', search: useLocation().search }} />

export default PostingsRedirect
