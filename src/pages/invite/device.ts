export type InviteDevice = 'ios' | 'android' | 'computer'

export const inviteDevice = (userAgent: string, maxTouchPoints: number): InviteDevice => {
  if (/iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1)) return 'ios'
  if (/Android/i.test(userAgent)) return 'android'
  return 'computer'
}

export const currentDevice = (): InviteDevice =>
  typeof navigator === 'undefined' ? 'computer' : inviteDevice(navigator.userAgent, navigator.maxTouchPoints ?? 0)
