import { db } from '../../db/db'
import { buildAssistantContext } from './assistantContext'

/** Read when a question is sent, so the assistant always sees the plan as it is now. */
export async function loadAssistantContext(now = new Date()): Promise<string> {
  const [profile, settings, templates, week, weights] = await Promise.all([
    db.profile.get('me'),
    db.settings.get('app'),
    db.templates.orderBy('order').toArray(),
    db.weekPlan.orderBy('day').toArray(),
    db.bodyWeights.toArray(),
  ])
  return buildAssistantContext({ answers: profile?.answers, settings, templates, week, weights, today: now })
}
