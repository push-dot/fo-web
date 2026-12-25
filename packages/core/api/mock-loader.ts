import { mockBuild } from '../utils/bridge'

export const loadMock = () => (mockBuild ? import('@web/testing/mock') : Promise.reject(new Error('mock is not in this build')))
