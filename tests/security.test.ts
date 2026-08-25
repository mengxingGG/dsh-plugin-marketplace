import type { IncomingMessage } from 'node:http'
import { describe, expect, it } from 'vitest'
import { trustedRequest } from '../src/index.ts'

function request(method: string, host?: string, origin?: string): IncomingMessage {
  return { method, headers: { ...(host === undefined ? {} : { host }), ...(origin === undefined ? {} : { origin }) } } as IncomingMessage
}

describe('route trust', () => {
  it('requires a same-origin loopback POST by default', () => {
    expect(trustedRequest(request('POST', '127.0.0.1:3080', 'http://127.0.0.1:3080'), false)).toBe(true)
    expect(trustedRequest(request('GET', '127.0.0.1:3080', 'http://127.0.0.1:3080'), false)).toBe(false)
    expect(trustedRequest(request('POST', '127.0.0.1:3080', 'https://attacker.example'), false)).toBe(false)
    expect(trustedRequest(request('POST', 'host.example', 'https://host.example'), false)).toBe(false)
    expect(trustedRequest(request('POST', 'host.example', 'https://host.example'), true)).toBe(true)
  })
})
