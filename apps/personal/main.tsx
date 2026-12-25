import '@push/design-system/tokens.css'
import '../../packages/ui/styles.css'
import '../../packages/ui/print.css'
import { boot } from '@web/shell/boot'
import { createPersonalRouter } from './router'

boot(createPersonalRouter)
