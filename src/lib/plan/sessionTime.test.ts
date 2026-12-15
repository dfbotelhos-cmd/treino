import { describe, expect, it } from 'vitest'
import { SESSION_MINUTES, sessionTimeLabel, sessionWindow } from './sessionTime'

describe('session time ranges', () => {
  it('labels the four options as ranges', () => {
    expect(SESSION_MINUTES.map(sessionTimeLabel)).toEqual(['Até 45 min', '46–60 min', '61–75 min', '76–90 min'])
  })

  it('fills each range from its first minute up to its last', () => {
    expect(sessionWindow(90)).toEqual({ min: 76, max: 90 })
    expect(sessionWindow(60)).toEqual({ min: 46, max: 60 })
    expect(sessionWindow(45)).toEqual({ min: 31, max: 45 })
  })
})
