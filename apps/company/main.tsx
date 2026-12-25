import '@push/design-system/tokens.css'
import '../../packages/ui/styles.css'
import '../../packages/ui/print.css'
import { boot } from '@web/shell/boot'
import { createCompanyRouter } from './router'

boot(createCompanyRouter)
