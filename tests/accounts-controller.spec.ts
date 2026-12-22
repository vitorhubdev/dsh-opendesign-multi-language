import { describe, expect, it } from 'vitest'
import { accountCommands } from '../src/client/accounts-controller.ts'

/** Build a client context whose remote namespaces answer from the given rows. */
function controllerOf(accounts: { id: string, name: string, apiKeyEnv: string }[], selected: string) {
  const updates: { ns: string, patch: Record<string, unknown> }[] = []
  const unset: string[] = []
  const row = { ns: 'opendesign-go', revision: 7, value: { accounts, apiKeyEnv: selected } }
  const ctx = {
    logger: { warn: () => {} },
    inject: (_deps: string[], callback: (ready: unknown) => void) => {
      callback({
        remote: {
          credentials: {
            set: async () => ({ ok: true, value: undefined }),
            unset: async (ref: string) => { unset.push(ref); return { ok: true, value: undefined } },
          },
          settings: {
            describe: async () => ({ ok: true, value: { writable: true, hasDocument: true, namespaces: [row] } }),
            update: async (ns: string, patch: Record<string, unknown>) => {
              updates.push({ ns, patch })
              return { ok: true, value: undefined }
            },
          },
        },
      })
    },
  }
  return { commands: accountCommands(ctx as never), updates, unset }
}

const A = { id: 'a', name: 'A', apiKeyEnv: 'OPENDESIGN_A' }
const B = { id: 'b', name: 'B', apiKeyEnv: 'OPENDESIGN_B' }
const C = { id: 'c', name: 'C', apiKeyEnv: 'OPENDESIGN_C' }

describe('account removal keeps the selection', () => {
  it('keeps the selected account when another account is removed', async () => {
    const { commands, updates } = controllerOf([A, B, C], 'OPENDESIGN_B')
    expect(await commands.execute({ kind: 'remove', ref: 'OPENDESIGN_C' })).toBe('applied')
    expect(updates).toHaveLength(1)
    expect(updates[0]?.patch).toEqual({ accounts: [A, B], apiKeyEnv: 'OPENDESIGN_B' })
  })

  it('falls back to the first remaining account when the selected one is removed', async () => {
    const { commands, updates } = controllerOf([A, B, C], 'OPENDESIGN_B')
    expect(await commands.execute({ kind: 'remove', ref: 'OPENDESIGN_B' })).toBe('applied')
    expect(updates[0]?.patch).toEqual({ accounts: [A, C], apiKeyEnv: 'OPENDESIGN_A' })
  })

  it('refuses to remove the last account', async () => {
    const { commands, updates } = controllerOf([A], 'OPENDESIGN_A')
    expect(await commands.execute({ kind: 'remove', ref: 'OPENDESIGN_A' })).toBe('rejected')
    expect(updates).toEqual([])
  })
})
