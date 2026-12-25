import renderFirstView from '../../dist-ssr/render-first-view.js'
import headersFile from '../../public/_headers'
import { createHandler } from './handler'

export default createHandler(headersFile, renderFirstView)
