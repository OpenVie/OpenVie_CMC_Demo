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

import { useMemo, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { ChevronDown } from "lucide-react"
import { Link } from "@/i18n/navigation"
import type { AppLocale } from "@/i18n/routing"
import {
  getDocumentationGroups,
  isDocumentationHrefActive,
  type DocumentationGroupId,
  type DocumentationPage,
} from "@/lib/documentation"
import { cn } from "@/lib/utils"

export function DocumentationNav({ pages, pathname, onNavigate }: { pages: DocumentationPage[]; pathname: string; onNavigate?: () => void }) {
  const locale = useLocale() as AppLocale
  const t = useTranslations("DocumentationShell")
  const groups = useMemo(() => getDocumentationGroups(locale), [locale])
  const activeGroup = pages.find((page) => isDocumentationHrefActive(page.href, pathname))?.group
  const [openGroups, setOpenGroups] = useState<Set<DocumentationGroupId>>(() => new Set(activeGroup ? [activeGroup] : []))
  const [previousPathname, setPreviousPathname] = useState(pathname)
  if (pathname !== previousPathname) {
    setPreviousPathname(pathname)
    if (activeGroup) setOpenGroups((current) => current.has(activeGroup) ? current : new Set(current).add(activeGroup))
  }

  return (
    <nav aria-label={t("navigation")} className="space-y-3">
      {groups.map((group) => {
        const id = `documentation-group-${group.id}`
        const open = openGroups.has(group.id)
        const pagesInGroup = pages.filter((page) => page.group === group.id)
        return (
          <section key={group.id}>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={id}
              onClick={() => setOpenGroups((current) => {
                const next = new Set(current)
                if (next.has(group.id)) next.delete(group.id)
                else next.add(group.id)
                return next
              })}
              className="flex w-full items-center justify-between rounded px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-[var(--ov-docs-muted)] hover:bg-[var(--ov-docs-surface)]"
            >
              <span>{group.title}</span>
              <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform", open && "rotate-180")} />
            </button>
            <div id={id} hidden={!open} className="space-y-1">
              {pagesInGroup.map((page) => {
                const active = isDocumentationHrefActive(page.href, pathname)
                return (
                  <Link
                    key={page.href}
                    href={page.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn("block rounded-md px-3 py-2 text-sm transition-colors", active ? "bg-primary/10 font-semibold text-primary" : "text-[var(--ov-docs-muted)] hover:bg-[var(--ov-docs-surface)] hover:text-[var(--ov-docs-text)]")}
                  >
                    {page.title}
                  </Link>
                )
              })}
            </div>
          </section>
        )
      })}
    </nav>
  )
}
