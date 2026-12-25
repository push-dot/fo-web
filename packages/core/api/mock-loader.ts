import { mockBuild } from '../utils/bridge'

export const loadMock = () => (mockBuild ? import('../../../src/shared/api/mock') : Promise.reject(new Error('mock is not in this build')))
