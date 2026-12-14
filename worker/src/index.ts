import Anthropic from '@anthropic-ai/sdk'
import { googleKeys } from './auth'
import { handleRequest, type Env, type ErrorKind } from './handler'

/*
 * Help chat server (Cloudflare Worker). The Anthropic key lives only here, as a secret:
 * never in the app or in the repository. The app talks to this Worker, which checks the
 * Firebase login and the daily limit before calling Claude.
 */

const keys = googleKeys()

function errorKind(error: unknown): ErrorKind {
  if (error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError) return 'busy'
  if (error instanceof Anthropic.APIConnectionError) return 'busy'
  // Bad key, no credits, spend limit reached, invalid request: needs someone to look at the setup.
  return 'unavailable'
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handleRequest(request, env, {
      keys,
      now: Date.now,
      startStream: (params, apiKey) => new Anthropic({ apiKey, maxRetries: 1 }).beta.messages.stream(params),
      errorKind,
    })
  },
}
