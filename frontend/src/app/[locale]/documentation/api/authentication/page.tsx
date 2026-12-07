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
import { Callout, DocArticle, DocSection, RelatedLinks } from "@/components/documentation/DocumentationComponents"
import { Link } from "@/i18n/navigation"
import type { AppLocale } from "@/i18n/routing"
import { documentationPage } from "@/lib/documentation"
import spec from "@/data/openapi.json"
import type { OpenApiDocument } from "@/lib/openapi-docs"

type PageProps = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  const page = documentationPage("/documentation/api/authentication", locale as AppLocale)
  return { title: page.title, description: page.description }
}

export default async function ApiAuthenticationPage({ params }: PageProps) {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "DocumentationApi" })
  const content = await getTranslations({ locale: locale as AppLocale, namespace: "DocumentationContent.apiAuth" })
  const page = documentationPage("/documentation/api/authentication", locale as AppLocale)
  const sections = Object.fromEntries(page.sections.map((section) => [section.id, section.title]))
  const document = spec as OpenApiDocument
  const bearer = document.components?.securitySchemes?.bearerAuth as { description?: string; scheme?: string; bearerFormat?: string } | undefined

  return (
    <DocArticle title={page.title} description={page.description}>
      <DocSection id="bearer" title={sections.bearer}>
        <p>{content("bearer")}</p>
        <pre className="overflow-x-auto rounded-lg border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] p-4 font-mono text-sm">Authorization: {bearer?.scheme ?? "Bearer"} &lt;JWT or ovk_ API key&gt;</pre>
        <Callout type="security">{t("auth.tenantText")}</Callout>
      </DocSection>
      <DocSection id="login" title={sections.login}><p>{t("auth.loginText")} {content("session")}</p></DocSection>
      <DocSection id="refresh" title={sections.refresh}><p>{t("auth.refreshText")}</p></DocSection>
      <DocSection id="api-key" title={sections["api-key"]}>
        <p>{t("auth.apiKeyText")} {content("machine")}</p>
        <pre className="overflow-x-auto rounded-lg border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] p-4 font-mono text-sm">{"curl -H 'Authorization: Bearer ovk_…' \"${API_BASE_URL}/api/v1/documents\""}</pre>
        <Link href="/documentation/api-keys" className="font-medium text-primary">{t("auth.apiKeyGuide")}</Link>
      </DocSection>
      <DocSection id="csrf" title={sections.csrf}><p>{t("auth.csrfText")} {content("csrf")}</p><code className="rounded bg-[var(--ov-docs-surface)] px-2 py-1">XSRF-TOKEN</code></DocSection>
      <RelatedLinks links={[
        { href: "/documentation/auth", title: t("auth.sessionGuide"), description: t("auth.sessionGuideText") },
        { href: "/documentation/api-keys", title: t("auth.apiKeyGuide"), description: t("auth.apiKeyGuideText") },
      ]} />
    </DocArticle>
  )
}
