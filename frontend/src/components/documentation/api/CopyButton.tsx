// Copyright 2026 LinkedNodeDigital
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

"use client"

import { useEffect, useRef, useState } from "react"

type Props = { text: string; label?: string; copiedLabel?: string; className?: string }

async function writeClipboard(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  const area = document.createElement("textarea")
  area.value = text
  area.setAttribute("readonly", "")
  area.style.position = "fixed"
  area.style.opacity = "0"
  document.body.appendChild(area)
  area.select()
  area.setSelectionRange(0, area.value.length)
  const copied = document.execCommand("copy")
  area.remove()
  if (!copied) throw new Error("Clipboard unavailable")
}

export default function CopyButton({ text, label = "Copy", copiedLabel = "Copied", className = "" }: Props) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  async function handleCopy() {
    try {
      await writeClipboard(text)
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }
  return <button type="button" onClick={() => void handleCopy()} aria-label={copied ? copiedLabel : label} title={copied ? copiedLabel : label} className={`ov-code-copy ${className}`}><span aria-live="polite">{copied ? copiedLabel : label}</span></button>
}
