import { describe, expect, it } from 'vitest'
import { launcherArgs, scrubEnvironment } from '../src/installer.ts'

describe('installer helpers', () => {
  it('removes credential-like environment variables', () => {
    expect(scrubEnvironment({ PATH: 'bin', DSH_HOME: 'home', DEEPSEEK_API_KEY: 'secret', GITHUB_TOKEN: 'token' }))
      .toEqual({ PATH: 'bin', DSH_HOME: 'home' })
  })

  it('replays loaders but not debugger flags', () => {
    expect(launcherArgs(['--inspect=9230', '--expose-internals', '--import', 'tsx/esm', '--loader=custom']))
      .toEqual(['--expose-internals', '--import', 'tsx/esm', '--loader=custom'])
  })
})
