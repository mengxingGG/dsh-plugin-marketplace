/** Same-origin GitHub plugin marketplace for a DeepSeek Harness Web profile. */

import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-host-webserver'
import z from '@deepseek-ai/schemastery'
import getRawBody from 'raw-body'
import { inspectPlugin, searchPlugins, type GitHubOptions } from './github.ts'
import { installPlugin } from './installer.ts'
import {
  ADD_ROUTE,
  SEARCH_ROUTE,
  type MarketplaceAddReceipt,
  type MarketplaceResponse,
  type MarketplaceSearchResult,
} from './types.ts'

export const name = 'dsh-plugin-marketplace'
export const inject = ['webServer']

const DEFAULT_TOPIC = 'dsh-plugin'
const DEFAULT_MAX_RESULTS = 8
const DEFAULT_REQUEST_TIMEOUT_MS = 15_000
const DEFAULT_INSTALL_TIMEOUT_MS = 5 * 60_000

/** Deployment controls; the browser cannot override these values. */
export interface Config {
  readonly topic: string
  readonly searchMaxResults: number
  readonly requestTimeoutMs: number
  readonly installTimeoutMs: number
  readonly profile: string
  readonly tokenEnv: string
  readonly allowRemote: boolean
}

export const Config: z<Config> = z.object({
  topic: z.string().default(DEFAULT_TOPIC),
  searchMaxResults: z.number().step(1).min(1).max(30).default(DEFAULT_MAX_RESULTS),
  requestTimeoutMs: z.number().step(1).min(1).default(DEFAULT_REQUEST_TIMEOUT_MS),
  installTimeoutMs: z.number().step(1).min(1).default(DEFAULT_INSTALL_TIMEOUT_MS),
  profile: z.string().pattern(/^[A-Za-z0-9._-]+$/).default('web'),
  tokenEnv: z.string().pattern(/^[A-Za-z_][A-Za-z0-9_]*$/).default('GITHUB_TOKEN'),
  allowRemote: z.boolean().default(false),
})

function sendJson<T>(response: ServerResponse, status: number, body: MarketplaceResponse<T>): void {
  response.writeHead(status, {
    'cache-control': 'no-store',
    'content-type': 'application/json; charset=utf-8',
    'x-content-type-options': 'nosniff',
  })
  response.end(JSON.stringify(body))
}

function loopbackHostname(hostname: string): boolean {
  return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '[::1]'
}

/** Require an exact same-origin POST and, by default, a loopback authority. */
export function trustedRequest(request: IncomingMessage, allowRemote: boolean): boolean {
  if (request.method !== 'POST') return false
  const host = request.headers.host
  const origin = request.headers.origin
  if (host === undefined || origin === undefined) return false
  try {
    const url = new URL(origin)
    return (url.protocol === 'http:' || url.protocol === 'https:')
      && url.host === host
      && (allowRemote || loopbackHostname(url.hostname))
  } catch {
    return false
  }
}

async function readObject(request: IncomingMessage): Promise<Record<string, unknown>> {
  const body = await getRawBody(request, { encoding: true, limit: 4 * 1024 })
  const value: unknown = JSON.parse(body)
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('request body must be a JSON object')
  }
  return value as Record<string, unknown>
}

function githubOptions(config: Config): GitHubOptions {
  const token = process.env[config.tokenEnv]
  return {
    maxResults: config.searchMaxResults,
    requestTimeoutMs: config.requestTimeoutMs,
    topic: config.topic,
    ...(token === undefined || token === '' ? {} : { token }),
  }
}

/** Register the search and install routes with lifecycle-owned disposal. */
export function apply(ctx: Context, config: Config): void {
  let installing = false

  const search = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (!trustedRequest(request, config.allowRemote)) {
      sendJson<MarketplaceSearchResult>(response, 403, { ok: false, error: 'same-origin access required' })
      return
    }
    try {
      const body = await readObject(request)
      const query = typeof body.query === 'string' ? body.query : ''
      sendJson(response, 200, { ok: true, value: await searchPlugins(query, githubOptions(config)) })
    } catch (error) {
      ctx.logger.warn(error)
      sendJson<MarketplaceSearchResult>(response, 502, {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  const add = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (!trustedRequest(request, config.allowRemote)) {
      sendJson<MarketplaceAddReceipt>(response, 403, { ok: false, error: 'same-origin access required' })
      return
    }
    if (installing) {
      sendJson<MarketplaceAddReceipt>(response, 409, { ok: false, error: 'another plugin installation is running' })
      return
    }
    installing = true
    try {
      const body = await readObject(request)
      if (typeof body.repository !== 'string') throw new Error('repository must be a string')
      const entry = await inspectPlugin(body.repository, githubOptions(config))
      if (entry === undefined) throw new Error('repository root package.json does not declare dsh.bundle.patch')
      const result = await installPlugin(entry, { profile: config.profile, timeoutMs: config.installTimeoutMs })
      if (result.code !== 0) throw new Error(`plugin installer exited with code ${String(result.code)}\n${result.output}`)
      sendJson(response, 200, {
        ok: true,
        value: { repository: entry.repository, packageName: entry.packageName, restartRequired: true },
      })
    } catch (error) {
      ctx.logger.warn(error)
      sendJson<MarketplaceAddReceipt>(response, 500, {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      })
    } finally {
      installing = false
    }
  }

  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path: SEARCH_ROUTE, handler: search }),
    `dsh-plugin-marketplace: ${SEARCH_ROUTE}`,
  )
  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path: ADD_ROUTE, handler: add }),
    `dsh-plugin-marketplace: ${ADD_ROUTE}`,
  )
}

export type {
  MarketplaceAddReceipt,
  MarketplaceEntry,
  MarketplaceResponse,
  MarketplaceSearchResult,
} from './types.ts'
