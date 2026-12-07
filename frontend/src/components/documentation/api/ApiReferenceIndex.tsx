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
import { useTranslations } from "next-intl"
import { LockKeyhole, Search, X } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { endpointSlug, HTTP_METHODS, tagSlug, type HttpMethod, type TagGroup } from "@/lib/openapi-docs"

export function ApiReferenceIndex({ groups }: { groups: TagGroup[] }) {
  const t = useTranslations("DocumentationApi")
  const [query, setQuery] = useState("")
  const [method, setMethod] = useState<"all" | HttpMethod>("all")
  const [tag, setTag] = useState("all")

  const filteredGroups = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return groups.map((group) => ({
      ...group,
      endpoints: group.endpoints.filter((endpoint) => {
        if (method !== "all" && endpoint.method !== method) return false
        if (tag !== "all" && group.tag !== tag) return false
        return !normalizedQuery || [endpoint.path, endpoint.operation.summary, endpoint.operation.description]
          .some((value) => value?.toLocaleLowerCase().includes(normalizedQuery))
      }),
    })).filter((group) => group.endpoints.length > 0)
  }, [groups, method, query, tag])
  const count = filteredGroups.reduce((total, group) => total + group.endpoints.length, 0)
  const hasFilters = query.length > 0 || method !== "all" || tag !== "all"

  function clearFilters() {
    setQuery("")
    setMethod("all")
    setTag("all")
  }

  return (
    <div className="space-y-7">
      <section className="ov-api-filters grid gap-3 rounded-xl border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] p-4 sm:grid-cols-[minmax(0,1fr)_160px_190px_auto]">
        <label className="relative block min-w-0">
          <span className="sr-only">{t("searchPlaceholder")}</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ov-docs-muted)]" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("searchPlaceholder")} className="ov-api-filter-input w-full rounded-md border border-[var(--ov-docs-border)] bg-[var(--ov-docs-bg)] py-2 pl-9 pr-3 text-sm text-[var(--ov-docs-text)] outline-none focus:border-primary" />
        </label>
        <label className="grid gap-1 text-xs text-[var(--ov-docs-muted)]"><span>{t("method")}</span><select value={method} onChange={(event) => setMethod(event.target.value as "all" | HttpMethod)} className="rounded-md border border-[var(--ov-docs-border)] bg-[var(--ov-docs-bg)] px-2 py-2 text-sm text-[var(--ov-docs-text)]"><option value="all">{t("allMethods")}</option>{HTTP_METHODS.map((item) => <option key={item} value={item}>{item.toUpperCase()}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-[var(--ov-docs-muted)]"><span>{t("tag")}</span><select value={tag} onChange={(event) => setTag(event.target.value)} className="rounded-md border border-[var(--ov-docs-border)] bg-[var(--ov-docs-bg)] px-2 py-2 text-sm text-[var(--ov-docs-text)]"><option value="all">{t("allTags")}</option>{groups.map((group) => <option key={group.tag} value={group.tag}>{group.tag}</option>)}</select></label>
        {hasFilters ? <button type="button" onClick={clearFilters} className="inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm text-[var(--ov-docs-muted)] hover:bg-[var(--ov-docs-surface-strong)] hover:text-[var(--ov-docs-text)]"><X aria-hidden="true" className="size-4" />{t("clearFilters")}</button> : <span />}
      </section>
      <p className="text-sm text-[var(--ov-docs-muted)]" aria-live="polite">{t("resultCount", { count })}</p>
      {filteredGroups.length === 0 ? <p className="rounded-lg border border-dashed border-[var(--ov-docs-border)] px-5 py-12 text-center text-sm text-[var(--ov-docs-muted)]">{t("noResults")}</p> : (
        <div className="space-y-9">
          {filteredGroups.map((group) => (
            <section key={group.tag} id={`group-${tagSlug(group.tag)}`} className="scroll-mt-24 space-y-3">
              <header className="flex items-baseline justify-between gap-3"><h2 className="text-lg font-semibold text-[var(--ov-docs-text)]">{group.tag}</h2><span className="text-xs text-[var(--ov-docs-muted)]">{group.endpoints.length}</span></header>
              <div className="divide-y divide-[var(--ov-docs-border)] overflow-hidden rounded-xl border border-[var(--ov-docs-border)]">
                {group.endpoints.map((endpoint) => (
                  <Link key={endpoint.id} href={`/documentation/api/reference/${endpointSlug(endpoint)}`} className="ov-api-index-row grid min-w-0 gap-3 bg-[var(--ov-docs-surface)] px-4 py-4 transition-colors hover:bg-[var(--ov-docs-surface-strong)] sm:grid-cols-[110px_minmax(0,1fr)_auto] sm:items-start">
                    <span className="flex items-center gap-2"><span className={`ov-method-chip ov-method-${endpoint.method}`}>{endpoint.method.toUpperCase()}</span><code className="sr-only">{endpoint.method.toUpperCase()}</code></span>
                    <span className="min-w-0"><code className="block break-all text-sm font-semibold text-[var(--ov-docs-text)]">{endpoint.path}</code><span className="mt-1 block text-sm font-medium text-[var(--ov-docs-text)]">{endpoint.operation.summary ?? endpoint.path}</span>{endpoint.operation.description && <span className="mt-1 line-clamp-2 block text-xs leading-5 text-[var(--ov-docs-muted)]">{endpoint.operation.description}</span>}</span>
                    <span className="flex items-center gap-2 text-xs text-[var(--ov-docs-muted)]">{endpoint.operation.security?.length ? <><LockKeyhole aria-hidden="true" className="size-3.5" /><span className="sr-only">{t("requiresAuth")}</span></> : <span>{t("public")}</span>}</span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
