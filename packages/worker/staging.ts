import handler from './index'
import { stagingAnswer } from './staging-answer'

export default { fetch: stagingAnswer(handler.fetch) }
