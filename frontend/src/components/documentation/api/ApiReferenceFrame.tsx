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

import type { ReactNode } from "react"
import { getTranslations } from "next-intl/server"
import type { TagGroup } from "@/lib/openapi-docs"
import { ApiReferenceSidebar } from "@/components/documentation/api/ApiReferenceSidebar"

export async function ApiReferenceFrame({ groups, activeEndpoint, children }: { groups: TagGroup[]; activeEndpoint?: string; children: ReactNode }) {
  const t = await getTranslations("DocumentationApi")
  return (
    <div className="grid min-w-0 gap-8 xl:grid-cols-[280px_minmax(0,1fr)] 2xl:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] overflow-y-auto xl:block">
        <ApiReferenceSidebar groups={groups} activeEndpoint={activeEndpoint} idPrefix="desktop" />
      </aside>
      <div className="min-w-0">
        <details className="mb-6 rounded-lg border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] xl:hidden">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">{t("browseEndpoints")}</summary>
          <div className="max-h-[60dvh] overflow-y-auto border-t border-[var(--ov-docs-border)] p-3">
            <ApiReferenceSidebar groups={groups} activeEndpoint={activeEndpoint} idPrefix="mobile" />
          </div>
        </details>
        {children}
      </div>
    </div>
  )
}
