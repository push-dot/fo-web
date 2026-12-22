const INVITE_CODE_IN_TEXT = /(\/invite\/)[^/\s?#"'<>)]+/gi

export const redactInviteCode = (text: string) => text.replace(INVITE_CODE_IN_TEXT, '$1[code]')
