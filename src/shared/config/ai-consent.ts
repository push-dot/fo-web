export const AI_NOTICE_VERSION = 'web-employer-1.1'

export const botAiSwitchLive = (value: unknown = import.meta.env.VITE_BOT_AI_SWITCH_LIVE) => value === '1'

export const AI_TRANSFER_LABEL = 'AI 제공사에 정보 보내기'

export const AI_TRANSFER_LABEL_EN = 'Send data to AI providers'

export const AI_TRANSFER_DESCRIPTION = '에이전트가 답하는 데 필요한 정보를 해외 AI 제공사로 보내요.'

export const AI_TRANSFER_DESCRIPTION_PERSONAL = 'Push Bot이 답하는 데 필요한 정보를 해외 AI 제공사로 보내요.'

export const AI_TRANSFER_OFF_BODY_PERSONAL_BASE =
  'Push Bot의 채팅과 Code, 스캔 문서 읽기, 메모리 정리, 공고 적합도 평가가 멈춰요. 저장된 대화와 서류는 그대로 남아요.'

export const AI_TRANSFER_OFF_BODY_PERSONAL_APP = `${AI_TRANSFER_OFF_BODY_PERSONAL_BASE} 다시 켜려면 Push Bot 앱의 마이 › 계정에서 켜 주세요.`

export const AI_TRANSFER_APP_ON_HINT = 'Push Bot 앱의 마이 › 계정에서 켤 수 있어요.'

export const AI_TRANSFER_OFF_BODY_EMPLOYER =
  '에이전트 채팅이 멈춰요. 저장된 대화는 그대로 남아요. 언제든 다시 켤 수 있어요.'

export const AI_TRANSFER_STATE_OFF = '꺼짐'
