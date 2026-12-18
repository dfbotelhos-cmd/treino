import { describe, expect, it } from 'vitest'
import { seedExercises } from '../db/seed/exercises'
import { sampleTemplates, sampleWeekPlan } from '../test/sampleWorkout'
import { defaultSettings } from '../db/seed/settings'
import {
  backupFileName,
  backupOverdueDays,
  backupSummary,
  makeBackup,
  parseBackup,
  type BackupData,
} from './backup'
import { at, session } from './testSessions'

function data(extra: Partial<BackupData> = {}): BackupData {
  return {
    exercises: seedExercises,
    templates: sampleTemplates,
    weekPlan: sampleWeekPlan,
    sessions: [session('a', at(2026, 12, 1), { x: [[20, 10]] }), session('b', at(2026, 12, 8), { x: [[22, 10]] })],
    bodyWeights: [{ date: '2026-12-08', kg: 57.6 }],
    settings: [defaultSettings],
    meta: [{ key: 'seedVersion', value: 1 }],
    ...extra,
  }
}

describe('backup file', () => {
  it('round-trips through JSON', () => {
    const file = makeBackup(data(), new Date(2026, 11, 11, 9))
    const parsed = parseBackup(JSON.stringify(file))
    expect(parsed).toEqual({ ok: true, backup: file })
  })

  it('names the file with the local date', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59))).toBe('vortex-backup-2026-01-05.json')
  })

  it('rejects files that are not a backup, with a message in Portuguese', () => {
    expect(parseBackup('não é json')).toEqual({ ok: false, error: expect.stringContaining('JSON válido') })
    expect(parseBackup('{"a":1}')).toEqual({ ok: false, error: 'Este arquivo não é um backup do Vortex Progression.' })
    expect(parseBackup('[]')).toEqual({ ok: false, error: 'Este arquivo não é um backup do Vortex Progression.' })
  })

  it('rejects a newer version and damaged tables', () => {
    const file = makeBackup(data(), new Date())
    expect(parseBackup(JSON.stringify({ ...file, version: 99 }))).toEqual({
      ok: false,
      error: expect.stringContaining('versão mais nova'),
    })
    const broken = { ...file, data: { ...file.data, bodyWeights: [{ date: '8/12', kg: 57 }] } }
    expect(parseBackup(JSON.stringify(broken))).toEqual({ ok: false, error: expect.stringContaining('pesagens') })
    const noSessions = { ...file, data: { ...file.data, sessions: undefined } }
    expect(parseBackup(JSON.stringify(noSessions))).toEqual({ ok: false, error: expect.stringContaining('treinos') })
    const noSettings = { ...file, data: { ...file.data, settings: [] } }
    expect(parseBackup(JSON.stringify(noSettings))).toEqual({ ok: false, error: expect.stringContaining('ajustes') })
  })

  it('still opens backups from before Vortex Progression, with the diet check-ins left out', () => {
    const old = makeBackup(data(), new Date(2026, 11, 11, 9))
    const raw = JSON.parse(JSON.stringify(old)) as { data: Record<string, unknown> }
    raw.data.dietLogs = [{ date: '2026-12-08', doneMealIds: ['breakfast'] }]
    ;(raw.data.settings as Record<string, unknown>[])[0]!.dietTargets = { kcal: 3000, proteinG: 160 }
    const parsed = parseBackup(JSON.stringify(raw))
    expect(parsed.ok).toBe(true)
  })

  it('summarizes what will be restored', () => {
    expect(backupSummary(data())).toEqual({
      finishedSessions: 2,
      firstAt: at(2026, 12, 1),
      lastAt: at(2026, 12, 8),
      templates: sampleTemplates.length,
      bodyWeights: 1,
    })
    expect(backupSummary(data({ sessions: [] })).firstAt).toBeUndefined()
  })
})

describe('backupOverdueDays', () => {
  const now = at(2026, 12, 20)
  it('nothing to lose before the first workout', () => {
    expect(backupOverdueDays({ now })).toBeNull()
  })
  it('counts from the first workout when there was never a backup', () => {
    expect(backupOverdueDays({ firstSessionAt: at(2026, 12, 10), now })).toBeNull()
    expect(backupOverdueDays({ firstSessionAt: at(2026, 12, 6), now })).toBe(14)
  })
  it('counts from the last backup', () => {
    expect(backupOverdueDays({ firstSessionAt: at(2026, 10, 1), lastBackupAt: at(2026, 12, 15), now })).toBeNull()
    expect(backupOverdueDays({ firstSessionAt: at(2026, 10, 1), lastBackupAt: at(2026, 11, 30), now })).toBe(20)
  })
})
