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
import { ChevronDown } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { endpointSlug, shortPath, type TagGroup } from "@/lib/openapi-docs"
import { cn } from "@/lib/utils"
export function ApiReferenceSidebar({ groups, activeEndpoint, idPrefix = "api" }: { groups: TagGroup[]; activeEndpoint?: string; idPrefix?: string }) {
  const t = useTranslations("DocumentationApi")
  const activeTag = useMemo(() => groups.find((group) => group.endpoints.some((endpoint) => endpointSlug(endpoint) === activeEndpoint))?.tag, [activeEndpoint, groups])
  const [openTag, setOpenTag] = useState<string | null>(activeTag ?? groups[0]?.tag ?? null)
  const [previousEndpoint, setPreviousEndpoint] = useState(activeEndpoint)
  if (activeEndpoint !== previousEndpoint) {
    setPreviousEndpoint(activeEndpoint)
    setOpenTag(activeTag ?? groups[0]?.tag ?? null)
  }

  return (
    <nav aria-label={t("endpoints")} className="ov-api-nav space-y-1">
      <Link href="/documentation/api/reference" className={cn("mb-3 block rounded-md px-3 py-2 text-sm font-semibold", !activeEndpoint ? "bg-primary/10 text-primary" : "text-[var(--ov-docs-muted)] hover:bg-[var(--ov-docs-surface)] hover:text-[var(--ov-docs-text)]")}>
        {t("reference")}
      </Link>
      {groups.map((group, groupIndex) => {
        const groupId = `${idPrefix}-tag-${groupIndex}`
        const expanded = openTag === group.tag
        return (
          <section key={group.tag} className="ov-api-nav-group">
            <button type="button" aria-expanded={expanded} aria-controls={groupId} onClick={() => setOpenTag(expanded ? null : group.tag)} className="ov-api-nav-tag flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-xs font-semibold text-[var(--ov-docs-muted)] hover:bg-[var(--ov-docs-surface)]">
              <span className="min-w-0 truncate">{group.tag}</span>
              <span className="flex shrink-0 items-center gap-2"><span className="ov-api-nav-count">{group.endpoints.length}</span><ChevronDown aria-hidden="true" className={cn("size-3.5 transition-transform", expanded && "rotate-180")} /></span>
            </button>
            <div id={groupId} hidden={!expanded} className="space-y-0.5 pb-2">
              {group.endpoints.map((endpoint) => {
                const slug = endpointSlug(endpoint)
                const active = slug === activeEndpoint
                return (
                  <Link key={endpoint.id} href={`/documentation/api/reference/${slug}`} aria-current={active ? "page" : undefined} title={`${endpoint.method.toUpperCase()} ${endpoint.path}`} className={cn("ov-api-nav-endpoint block rounded-md px-3 py-2", active ? "bg-primary/10 text-primary" : "text-[var(--ov-docs-muted)] hover:bg-[var(--ov-docs-surface)] hover:text-[var(--ov-docs-text)]")}>
                    <span className="flex items-start gap-2"><span className={`ov-method-chip ov-method-${endpoint.method}`}>{endpoint.method.toUpperCase()}</span><code className="ov-api-nav-path">{shortPath(endpoint.path).split("/").filter(Boolean).map((segment, index) => <span key={index}>/{segment}<wbr /></span>)}</code></span>
                    <span className="ov-api-nav-summary mt-1 block pl-1">{endpoint.operation.summary ?? endpoint.path}</span>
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
