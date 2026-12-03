import { Dispatch, RefObject, SetStateAction, useEffect, useRef, useState } from 'react'

export type ElementStackItem = {
  overflow: string
  paddingRight: string
}

type ElementStackRecord = ElementStackItem & {
  count: number
  timer?: number
}

export type BodyScrollOptions = {
  scrollLayer?: boolean
  delayReset?: number
}

const defaultOptions: BodyScrollOptions = {
  scrollLayer: false,
  delayReset: 0,
}

const elementStack = new Map<HTMLElement, ElementStackRecord>()

const getOwnerPaddingRight = (element: Element): number => {
  const owner = element?.ownerDocument || document
  const view = owner.defaultView || window
  return Number.parseInt(view.getComputedStyle(element).paddingRight, 10) || 0
}

const getOwnerScrollbarWidth = (element: Element): number => {
  const doc = element?.ownerDocument || document
  return Math.abs(window.innerWidth - doc.documentElement.clientWidth)
}

const clearResetTimer = (record: ElementStackRecord) => {
  if (record.timer === undefined) return
  window.clearTimeout(record.timer)
  record.timer = undefined
}

const resetOverflow = (element: HTMLElement) => {
  const record = elementStack.get(element)
  if (!record || record.count > 0) return
  clearResetTimer(record)
  element.style.overflow = record.overflow
  element.style.paddingRight = record.paddingRight
  elementStack.delete(element)
}

const acquireOverflow = (element: HTMLElement) => {
  const record = elementStack.get(element)
  if (record) {
    clearResetTimer(record)
    record.count += 1
    return
  }
  const paddingRight = getOwnerPaddingRight(element)
  const scrollbarWidth = getOwnerScrollbarWidth(element)
  elementStack.set(element, {
    overflow: element.style.overflow,
    paddingRight: element.style.paddingRight,
    count: 1,
  })
  element.style.overflow = 'hidden'
  element.style.paddingRight = `${paddingRight + scrollbarWidth}px`
}

const releaseOverflow = (element: HTMLElement, delayReset: number = 0) => {
  const record = elementStack.get(element)
  if (!record || record.count <= 0) return
  record.count -= 1
  if (record.count > 0) return
  if (delayReset > 0) {
    record.timer = window.setTimeout(() => resetOverflow(element), delayReset)
    return
  }
  resetOverflow(element)
}

const useBodyScroll = (
  elementRef?: RefObject<HTMLElement> | null,
  options?: BodyScrollOptions,
): [boolean, Dispatch<SetStateAction<boolean>>] => {
  /* istanbul ignore next */
  if (typeof document === 'undefined') return [false, (t: boolean) => t]
  const elRef = elementRef || useRef<HTMLElement>(document.body)
  const [hidden, setHidden] = useState<boolean>(false)
  const safeOptions = {
    ...defaultOptions,
    ...(options || {}),
  }
  const holderRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const element = elRef && elRef.current
    const holder = holderRef.current
    if (holder && (!element || holder !== element)) {
      releaseOverflow(holder, safeOptions.delayReset)
      holderRef.current = null
    }
    if (!element) return

    if (hidden) {
      if (holderRef.current === element) return
      acquireOverflow(element)
      holderRef.current = element
      return
    }

    if (holderRef.current !== element) return
    releaseOverflow(element, safeOptions.delayReset)
    holderRef.current = null
  }, [hidden, elRef])

  useEffect(() => {
    return () => {
      if (!holderRef.current) return
      releaseOverflow(holderRef.current, 0)
      holderRef.current = null
    }
  }, [])

  return [hidden, setHidden]
}

export default useBodyScroll
