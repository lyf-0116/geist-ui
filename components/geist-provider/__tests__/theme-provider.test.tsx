import React from 'react'
import { mount } from 'enzyme'
import { GeistProvider, Themes, useAllThemes, useTheme } from 'components'

const ThemeProbe: React.FC<{ id: string }> = ({ id }) => {
  const theme = useTheme()
  const { themes } = useAllThemes()
  return (
    <div data-testid={id}>
      {theme.type}:{theme.palette.background}:{themes.length}
    </div>
  )
}

describe('ThemeProvider', () => {
  it('should inherit registered themes and the active theme through nested providers', () => {
    const brand = Themes.createFromLight({
      type: 'brand',
      palette: { background: '#0057ff' },
    })
    const otherBrand = Themes.createFromLight({
      type: 'other-brand',
      palette: { background: '#ff0080' },
    })

    const wrapper = mount(
      <GeistProvider themes={[brand]} themeType="brand">
        <ThemeProbe id="outer" />
        <GeistProvider>
          <ThemeProbe id="nested" />
          <GeistProvider themeType="brand">
            <ThemeProbe id="nested-same-type" />
          </GeistProvider>
        </GeistProvider>
        <GeistProvider themes={[otherBrand]} themeType="other-brand">
          <ThemeProbe id="sibling" />
          <GeistProvider themeType="brand">
            <ThemeProbe id="sibling-brand" />
          </GeistProvider>
        </GeistProvider>
      </GeistProvider>,
    )

    expect(wrapper.find('[data-testid="outer"]').text()).toBe('brand:#0057ff:3')
    expect(wrapper.find('[data-testid="nested"]').text()).toBe('brand:#0057ff:3')
    expect(wrapper.find('[data-testid="nested-same-type"]').text()).toBe(
      'brand:#0057ff:3',
    )
    expect(wrapper.find('[data-testid="sibling"]').text()).toBe('other-brand:#ff0080:4')
    expect(wrapper.find('[data-testid="sibling-brand"]').text()).toBe('brand:#0057ff:4')
    wrapper.unmount()
  })

  it('should keep empty string and zero overrides while inheriting unspecified keys', () => {
    const base = Themes.createFromLight({ type: 'base' })
    const updated = Themes.create(base, {
      type: 'updated',
      palette: { background: '', foreground: '#000' },
      expressiveness: { portalOpacity: 0 },
    })

    expect(updated.palette.background).toBe('')
    expect(updated.palette.foreground).toBe('#000')
    expect(updated.palette.accents_1).toBe(base.palette.accents_1)
    expect(updated.expressiveness.portalOpacity).toBe(0)
    expect(updated.expressiveness.shadowSmall).toBe(base.expressiveness.shadowSmall)
  })

  it('should replace array values and expose one entry per configured theme', () => {
    const first = Themes.createFromLight({
      type: 'copy-1',
      palette: { background: '#001' },
    })
    const themes = [first]

    for (let index = 2; index <= 5; index += 1) {
      themes.push(
        Themes.create(themes[index - 2], {
          type: `copy-${index}`,
          palette: { background: `#00${index}` },
        }),
      )
    }

    const customArray = { items: ['one'] } as unknown as Record<string, string[]>
    const withArray = Themes.create(first, {
      ...customArray,
      type: 'array-theme',
    } as unknown as any) as any
    const nextArray = Themes.create(withArray, {
      items: ['two'],
      type: 'next-array-theme',
    } as unknown as any) as any

    expect(withArray.items).toEqual(['one'])
    expect(nextArray.items).toEqual(['two'])

    const wrapper = mount(
      <GeistProvider themes={themes}>
        <ThemeProbe id="themes" />
      </GeistProvider>,
    )

    expect(wrapper.find('[data-testid="themes"]').text()).toBe('light:#fff:7')
    wrapper.unmount()
  })

  it('should not register the same theme type more than once', () => {
    const copies = Array.from({ length: 5 }, () =>
      Themes.createFromLight({
        type: 'duplicate',
        palette: { background: '#001' },
      }),
    )

    const wrapper = mount(
      <GeistProvider themes={copies}>
        <ThemeProbe id="themes" />
      </GeistProvider>,
    )

    expect(wrapper.find('[data-testid="themes"]').text()).toBe('light:#fff:3')
    wrapper.unmount()
  })
})
