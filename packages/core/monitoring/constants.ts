export const REPORT_PATH = '/_report'

export const APP_NAME = ['company', 'personal'].includes(import.meta.env.MODE) ? `push-web-${import.meta.env.MODE}` : 'push-fo-web'

export const REPORT_LIMIT = 5

export const MESSAGE_MAX = 300

export const STACK_MAX = 1500

export const RULE_NOT_LOADED = 'masked: rule not loaded'
