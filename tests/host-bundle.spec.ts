/**
 * Regression guard for the shipped host bundle's imports.
 *
 * The host entry is loaded by the DSH profile, which only provides the
 * `@deepseek-ai/*` host packages and Node built-ins. React is supplied by the
 * client shell exclusively. A host module (`usage-contract.ts`) re-exports
 * `windowLabel` from the client `usage-format.ts`; when that module started
 * importing the React-bearing i18n hook, the built `lib/index.js` gained
 * `import { useSyncExternalStore } from "react"` and the plugin failed to
 * activate with `ERR_MODULE_NOT_FOUND: Cannot find package 'react'`.
 *
 * Keeping the pure dictionary/lookup in `i18n-core.ts` (no React) fixes it;
 * this test makes sure the host bundle never grows a React import again.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const hostBundle = readFileSync(join(root, 'lib', 'index.js'), 'utf8')

/** Every bare static import/export specifier in an ESM file. */
function staticSpecifiers(source: string): string[] {
  const specs: string[] = []
  for (const match of source.matchAll(/^\s*(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/gm)) {
    specs.push(match[1] as string)
  }
  return specs
}

/** Imports inside the file can be indented (the bundle hoists some). */
function allStaticSpecifiers(source: string): string[] {
  const specs: string[] = []
  for (const match of source.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g)) {
    specs.push(match[1] as string)
  }
  return specs
}

describe('shipped host bundle', () => {
  it('never imports react or react-dom directly or transitively', () => {
    expect(hostBundle).not.toMatch(/(?:from|require\()\s*["']react(?:-dom)?(?:\/[^"']*)?["']/)
    expect(hostBundle).not.toMatch(/(?:from|require\()\s*["']react\/jsx-runtime["']/)
    expect(allStaticSpecifiers(hostBundle).filter((s) => s.startsWith('react'))).toEqual([])
  })

  it('only statically imports host packages and Node built-ins', () => {
    for (const spec of allStaticSpecifiers(hostBundle)) {
      const allowed = spec.startsWith('node:') || spec.startsWith('@deepseek-ai/')
      expect(allowed, `unexpected host import: ${spec}`).toBe(true)
    }
  })

  it('keeps the pure i18n lookup reachable without loading the React hook', () => {
    expect(hostBundle).toContain('// src/client/i18n-core.ts')
    expect(staticSpecifiers(hostBundle).length).toBeGreaterThan(0)
  })
})
