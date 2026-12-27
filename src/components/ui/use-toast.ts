"use client"

import * as React from "react"
import type { ToastActionElement, ToastProps } from "@/components/ui/toast"

type ToasterToast = ToastProps & {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  action?: ToastActionElement
}

type ToastInput = Omit<ToasterToast, "id">

const listeners = new Set<() => void>()
const removalTimers = new Map<string, ReturnType<typeof setTimeout>>()
let toasts: ToasterToast[] = []
let count = 0

function publish() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return toasts
}

function removeToast(id: string) {
  removalTimers.delete(id)
  toasts = toasts.filter((item) => item.id !== id)
  publish()
}

function scheduleRemoval(id: string) {
  if (removalTimers.has(id)) return

  removalTimers.set(
    id,
    setTimeout(() => removeToast(id), 500)
  )
}

export function dismiss({ id }: { id?: string } = {}) {
  toasts = toasts.map((item) =>
    !id || item.id === id ? { ...item, open: false } : item
  )
  publish()
  toasts
    .filter((item) => !id || item.id === id)
    .forEach((item) => scheduleRemoval(item.id))
}

export function toast(input: ToastInput) {
  const id = String(++count)
  const onOpenChange = input.onOpenChange
  const item: ToasterToast = {
    ...input,
    id,
    open: true,
    onOpenChange: (open) => {
      onOpenChange?.(open)
      if (!open) dismiss({ id })
    },
  }

  toasts = [...toasts, item]
  publish()

  const duration = input.duration ?? 5000
  if (Number.isFinite(duration) && duration > 0) {
    setTimeout(() => dismiss({ id }), duration)
  }

  return {
    id,
    dismiss: () => dismiss({ id }),
  }
}

export function useToast() {
  const snapshot = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot
  )
  return { toasts: snapshot, toast, dismiss }
}
