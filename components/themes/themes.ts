import { GeistUIThemes } from './presets/index'
import type { DeepPartial } from '../utils/types'
import lightTheme from './presets/default'
import darkTheme from './presets/dark'

export type GeistUserTheme = DeepPartial<GeistUIThemes> & { type: string }

export const isObject = (target: unknown) => target && typeof target === 'object'

const isPlainObject = (target: unknown): target is Record<string, unknown> => {
  if (!isObject(target) || Array.isArray(target)) return false
  const prototype = Object.getPrototypeOf(target)
  return prototype === Object.prototype || prototype === null
}

const hasOwnProperty = (target: Record<string, unknown>, key: PropertyKey): boolean =>
  Object.prototype.hasOwnProperty.call(target, key)

const cloneValue = <T>(value: T): T => {
  if (Array.isArray(value)) {
    return value.map(item => cloneValue(item)) as unknown as T
  }
  if (isPlainObject(value)) {
    const result: Record<string, unknown> = {}
    for (const key of Object.keys(value)) {
      result[key] = cloneValue(value[key])
    }
    return result as T
  }
  return value
}

export const deepDuplicable = <T extends Record<string, unknown>>(
  source: T,
  target: T,
): T => {
  if (!isPlainObject(target)) return cloneValue(source)
  if (!isPlainObject(source)) return cloneValue(target)

  const sourceKeys = Object.keys(source)
  const targetKeys = Object.keys(target)
  const keys = Array.from(new Set(sourceKeys.concat(targetKeys)))
  const result: Record<string, unknown> = {}

  for (const key of keys) {
    const sourceValue = source[key]
    const targetValue = target[key]

    if (hasOwnProperty(target, key) && targetValue !== undefined) {
      result[key] =
        isPlainObject(sourceValue) && isPlainObject(targetValue)
          ? deepDuplicable(sourceValue, targetValue)
          : cloneValue(targetValue)
    } else if (hasOwnProperty(source, key)) {
      result[key] = cloneValue(sourceValue)
    }
  }

  return result as T
}

const getPresets = (): Array<GeistUIThemes> => {
  return [lightTheme, darkTheme]
}

const getPresetStaticTheme = (): GeistUIThemes => {
  return lightTheme
}

const isAvailableThemeType = (type?: string): boolean => {
  if (!type) return false
  const presetThemes = getPresets()
  const hasType = presetThemes.find(theme => theme.type === type)
  return !hasType
}

const isPresetTheme = (
  themeOrType?: GeistUserTheme | GeistUIThemes | string,
): boolean => {
  if (!themeOrType) return false
  const isType = typeof themeOrType === 'string'
  const type = isType
    ? (themeOrType as string)
    : (themeOrType as Exclude<typeof themeOrType, string>).type
  return !isAvailableThemeType(type)
}

const hasUserCustomTheme = (themes: Array<GeistUIThemes> = []): boolean => {
  return !!themes.find(item => isAvailableThemeType(item.type))
}

const create = (base: GeistUIThemes, custom: GeistUserTheme): GeistUIThemes => {
  if (!isAvailableThemeType(custom.type)) {
    throw new Error('Duplicate or unavailable theme type')
  }

  return deepDuplicable(base, custom) as GeistUIThemes
}

const createFromDark = (custom: GeistUserTheme) => create(darkTheme, custom)
const createFromLight = (custom: GeistUserTheme) => create(lightTheme, custom)

const Themes = {
  isPresetTheme,
  isAvailableThemeType,
  hasUserCustomTheme,
  getPresets,
  getPresetStaticTheme,
  create,
  createFromDark,
  createFromLight,
}

export default Themes
