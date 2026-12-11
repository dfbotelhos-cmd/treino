import { describe, expect, it } from 'vitest'
import { bodyWeightsCsv, csvCell, csvFileName, sessionsCsv, toCsv } from './csv'
import { at, exercise, session } from './testSessions'

const BOM = String.fromCharCode(0xfeff)
const lines = (csv: string) => csv.replace(BOM, '').trimEnd().split('\r\n')

describe('csv cells', () => {
  it('uses comma decimals and quotes only when needed', () => {
    expect(csvCell(57.25)).toBe('57,25')
    expect(csvCell(1 / 3)).toBe('0,33')
    expect(csvCell('Supino; reto')).toBe('"Supino; reto"')
    expect(csvCell('pegada "aberta"')).toBe('"pegada ""aberta"""')
    expect(csvCell(undefined)).toBe('')
  })

  it('never lets a typed note become a formula', () => {
    expect(csvCell('=1+1')).toBe("'=1+1")
    expect(csvCell('-dor no ombro')).toBe("'-dor no ombro")
    expect(csvCell(-2)).toBe('-2')
  })

  it('starts with a BOM and ends lines with CRLF', () => {
    expect(toCsv(['a', 'b'], [[1, 'x']])).toBe(BOM + 'a;b\r\n1;x\r\n')
  })
})

describe('sessionsCsv', () => {
  const exercises = new Map([
    ['supino', { ...exercise('supino', 'chest'), name: 'Supino inclinado' }],
    ['barra', { ...exercise('barra', 'back'), name: 'Barra fixa' }],
  ])

  it('one row per done set, oldest workout first, finished only', () => {
    const late = session('b', at(2026, 12, 8, 7), { supino: [[22.5, 8], null] }, { isDeload: true })
    late.entries[0]!.note = 'banco 3'
    late.entries[0]!.substitutedFromId = 'barra'
    late.entries[0]!.sets[0]!.rir = 2
    const early = session('a', at(2026, 12, 1, 6), { barra: [[0, 6], [0, 5]] })
    const open = session('c', at(2026, 12, 9), { supino: [[30, 5]] }, { status: 'inProgress' })

    const rows = lines(sessionsCsv([late, open, early], exercises))
    expect(rows).toEqual([
      'Data;Hora;Treino;Deload;Exercício;No lugar de;Série;Carga (kg);Reps;RIR;1RM est. (kg);Observação',
      '2026-12-01;06:00;Treino;não;Barra fixa;;1;0;6;;;',
      '2026-12-01;06:00;Treino;não;Barra fixa;;2;0;5;;;',
      '2026-12-08;07:00;Treino;sim;Supino inclinado;Barra fixa;1;22,5;8;2;28,5;banco 3',
    ])
  })
})

describe('bodyWeightsCsv', () => {
  it('lists weigh-ins with the 4-week average', () => {
    const csv = bodyWeightsCsv([
      { date: '2026-12-08', kg: 57.6 },
      { date: '2026-12-01', kg: 57.3 },
    ])
    expect(lines(csv)).toEqual(['Data;Peso (kg);Média 4 semanas (kg)', '2026-12-01;57,3;57,3', '2026-12-08;57,6;57,45'])
  })

  it('file names carry the date', () => {
    expect(csvFileName('series', new Date(2026, 11, 11))).toBe('treino-series-2026-12-11.csv')
  })
})
