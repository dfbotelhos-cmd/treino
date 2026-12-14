import { describe, expect, it } from 'vitest'
import { defaultSettings } from '../../db/seed/settings'
import { sampleAnswers } from '../../test/answers'
import type { WorkoutTemplate } from '../../types/domain'
import { buildAssistantContext } from './assistantContext'

const today = new Date(2026, 11, 14)
const template = (id: string, name: string): WorkoutTemplate => ({ id, name, order: 0, items: [] })

describe('buildAssistantContext', () => {
  it('summarizes the plan with its numbers', () => {
    const text = buildAssistantContext({
      answers: sampleAnswers({ age: 16, injuries: ['shoulder'], allergies: ['peanut'], dislikedFoodIds: ['ovo'] }),
      settings: { ...defaultSettings, dietTargets: { kcal: 2750, proteinG: 115 } },
      templates: [template('a', 'Treino A'), template('b', 'Treino B')],
      week: [
        { day: 1, templateId: 'a' },
        { day: 2, templateId: 'b' },
      ],
      weights: [
        { date: '2026-12-01', kg: 57 },
        { date: '2026-12-10', kg: 57.5 },
      ],
      today,
    })
    expect(text).toContain('Hoje: Segunda, 14/12/2026.')
    expect(text).toContain('Idade: 16 anos. Sexo: masculino. Altura: 175 cm.')
    expect(text).toContain('Dores ou lesões informadas: ombro.')
    expect(text).toContain('Alergias: amendoim.')
    expect(text).toContain('Não come: ovo cozido.')
    expect(text).toContain('Peso atual: 57,5 kg (pesagem de 10/12/2026).')
    expect(text).toContain('Metas da dieta: 2750 kcal e 115 g de proteína por dia; cardápio original do app.')
    expect(text).toContain('Semana: Seg Treino A, Ter Treino B, Qua descanso')
  })

  it('never includes who the person is', () => {
    const text = buildAssistantContext({ answers: sampleAnswers(), settings: defaultSettings, today })
    expect(text).not.toMatch(/@|nome|e-mail/i)
  })

  it('works without the first questions', () => {
    expect(buildAssistantContext({ today })).toContain('Não respondeu às perguntas iniciais')
  })
})
