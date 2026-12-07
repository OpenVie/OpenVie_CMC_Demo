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

import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { Code2 } from "lucide-react"
import { ApiReferenceFrame } from "@/components/documentation/api/ApiReferenceFrame"
import { ApiReferenceIndex } from "@/components/documentation/api/ApiReferenceIndex"
import { Link } from "@/i18n/navigation"
import type { AppLocale } from "@/i18n/routing"
import { apiDocsBaseUrl, extractEndpoints, groupEndpointsByTag, type OpenApiDocument } from "@/lib/openapi-docs"
import { documentationPage } from "@/lib/documentation"
import spec from "@/data/openapi.json"

type PageProps = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  const page = documentationPage("/documentation/api/reference", locale as AppLocale)
  return { title: page.title, description: page.description }
}

export default async function ApiReferenceIndexPage({ params }: PageProps) {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "DocumentationApi" })
  const page = documentationPage("/documentation/api/reference", locale as AppLocale)
  const document = spec as OpenApiDocument
  const groups = groupEndpointsByTag(extractEndpoints(document), document)

  return (
    <ApiReferenceFrame groups={groups}>
      <header className="mb-8 border-b border-[var(--ov-docs-border)] pb-6">
        <p className="mb-2 text-sm font-semibold text-primary">{t("reference")}</p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ov-docs-text)] sm:text-4xl">{page.title}</h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-[var(--ov-docs-muted)]">{page.description}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-[var(--ov-docs-muted)]">
          <span>OpenAPI {document.openapi} · {document.info.version}</span>
          <code className="rounded border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] px-2 py-1">{apiDocsBaseUrl}</code>
          <Link href="/documentation/api/spec" className="inline-flex items-center gap-1.5 font-semibold text-primary"><Code2 aria-hidden="true" className="size-3.5" />{t("downloadSpec")}</Link>
        </div>
      </header>
      <ApiReferenceIndex groups={groups} />
    </ApiReferenceFrame>
  )
}
