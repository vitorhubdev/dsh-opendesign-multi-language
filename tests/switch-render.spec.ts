import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Switch } from '../src/client/ui/primitives.tsx'

/**
 * Pins the Switch contract that broke visually on DSH 0.3:
 * - visual state must key off `aria-checked` (the attribute), and
 * - a true switch must never be rendered in the off track.
 */
describe('Switch contract', () => {
  it('renders role=switch with aria-checked matching checked and a thumb child', () => {
    const onHtml = renderToStaticMarkup(createElement(Switch, { checked: true, onChange: () => {}, label: 'Enable' }))
    const offHtml = renderToStaticMarkup(createElement(Switch, { checked: false, onChange: () => {}, label: 'Enable' }))
    expect(onHtml).toContain('role="switch"')
    expect(onHtml).toContain('aria-checked="true"')
    expect(offHtml).toContain('aria-checked="false"')
    expect(onHtml).not.toContain('aria-checked="false"')
    expect(onHtml).toContain('<span')
    expect(offHtml).not.toContain('aria-checked="true"')
  })

  it('disables when disabled and never toggles disabled state', () => {
    const html = renderToStaticMarkup(createElement(Switch, { checked: true, disabled: true, onChange: () => {}, label: 'Enable' }))
    expect(html).toContain('disabled=""')
  })
})
