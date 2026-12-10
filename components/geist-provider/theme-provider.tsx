import React, { PropsWithChildren, useContext, useMemo } from 'react'
import Themes from '../themes'
import { GeistUIThemes } from '../themes/presets'
import { ThemeContext } from '../use-theme/theme-context'
import { AllThemesConfig, AllThemesContext } from '../use-all-themes/all-themes-context'

export interface Props {
  themeType?: string
  themes?: Array<GeistUIThemes>
}

const emptyThemes: Array<GeistUIThemes> = []

const mergeThemes = (
  parentThemes: Array<GeistUIThemes>,
  nextThemes: Array<GeistUIThemes>,
): Array<GeistUIThemes> => {
  if (!nextThemes.length) return parentThemes

  const themesByType = new Map<string, GeistUIThemes>()
  for (const theme of parentThemes) {
    themesByType.set(theme.type, theme)
  }
  for (const theme of nextThemes) {
    if (!Themes.isAvailableThemeType(theme.type)) continue
    themesByType.set(theme.type, theme)
  }
  return Array.from(themesByType.values())
}

const ThemeProvider: React.FC<PropsWithChildren<Props>> = ({
  children,
  themeType,
  themes = emptyThemes,
}) => {
  const parentAllThemes = useContext(AllThemesContext)
  const parentTheme = useContext(ThemeContext)

  const allThemes = useMemo<AllThemesConfig>(() => {
    return {
      themes: mergeThemes(parentAllThemes.themes, themes),
    }
  }, [parentAllThemes, themes])

  const currentTheme = useMemo<GeistUIThemes>(() => {
    const theme = themeType
      ? allThemes.themes.find(item => item.type === themeType)
      : undefined
    if (theme) return theme
    return parentTheme
  }, [allThemes, parentTheme, themeType])

  return (
    <AllThemesContext.Provider value={allThemes}>
      <ThemeContext.Provider value={currentTheme}>{children}</ThemeContext.Provider>
    </AllThemesContext.Provider>
  )
}

export default ThemeProvider
