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
import { Callout, DocArticle, DocSection } from "@/components/documentation/DocumentationComponents"
import type { AppLocale } from "@/i18n/routing"
import { documentationPage } from "@/lib/documentation"
import spec from "@/data/openapi.json"
import { extractEndpoints, type OpenApiDocument } from "@/lib/openapi-docs"

type PageProps = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  const page = documentationPage("/documentation/api/errors", locale as AppLocale)
  return { title: page.title, description: page.description }
}

export default async function ApiErrorsPage({ params }: PageProps) {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "DocumentationApi" })
  const content = await getTranslations({ locale: locale as AppLocale, namespace: "DocumentationContent.apiErrors" })
  const page = documentationPage("/documentation/api/errors", locale as AppLocale)
  const sections = Object.fromEntries(page.sections.map((section) => [section.id, section.title]))
  const document = spec as OpenApiDocument
  const statuses = [...new Set(extractEndpoints(document).flatMap((endpoint) => Object.keys(endpoint.operation.responses ?? {})))].sort((a, b) => Number(a) - Number(b))

  return (
    <DocArticle title={page.title} description={page.description}>
      <DocSection id="error-shape" title={sections["error-shape"]}>
        <p>{t("errors.shapeText")} {content("envelope")}</p>
        <pre className="overflow-x-auto rounded-lg border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] p-4 font-mono text-sm">{"{\n  \"error\": {\n    \"code\": \"…\",\n    \"message\": \"…\",\n    \"request_id\": \"…\"\n  }\n}"}</pre>
        <p>{t("errors.chatShapeText")}</p>
        <pre className="overflow-x-auto rounded-lg border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] p-4 font-mono text-sm">{"{\"error\":{\"code\":\"…\",\"message\":\"…\",\"request_id\":\"…\"}}"}</pre>
      </DocSection>
      <DocSection id="status-codes" title={sections["status-codes"]}>
        <p>{t("errors.statusText")} {content("status")}</p>
        <div className="flex flex-wrap gap-2">{statuses.map((status) => <span key={status} className="rounded-md border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] px-2.5 py-1 font-mono text-sm">{status}</span>)}</div>
      </DocSection>
      <DocSection id="auth-errors" title={sections["auth-errors"]}>
        <p>{t("errors.authText")}</p>
        <Callout type="security">{t("errors.tenantText")} {content("authorization")}</Callout>
      </DocSection>
    </DocArticle>
  )
}
