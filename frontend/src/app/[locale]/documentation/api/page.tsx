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
import { Callout, DocArticle, DocSection, RelatedLinks, Step, Steps } from "@/components/documentation/DocumentationComponents"
import { Link } from "@/i18n/navigation"
import type { AppLocale } from "@/i18n/routing"
import { apiDocsBaseUrl, extractEndpoints, type OpenApiDocument } from "@/lib/openapi-docs"
import { documentationPage } from "@/lib/documentation"
import spec from "@/data/openapi.json"

type PageProps = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  const page = documentationPage("/documentation/api", locale as AppLocale)
  return { title: page.title, description: page.description }
}

export default async function ApiOverviewPage({ params }: PageProps) {
  const { locale } = await params
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "DocumentationApi" })
  const content = await getTranslations({ locale: locale as AppLocale, namespace: "DocumentationContent.apiOverview" })
  const page = documentationPage("/documentation/api", locale as AppLocale)
  const sections = Object.fromEntries(page.sections.map((section) => [section.id, section.title]))
  const document = spec as OpenApiDocument
  const operations = extractEndpoints(document).length
  const schemas = Object.keys(document.components?.schemas ?? {}).length

  return (
    <DocArticle title={page.title} description={page.description}>
      <div className="flex flex-wrap gap-2">
        {[`OpenAPI ${document.openapi}`, `v${document.info.version}`, t("overview.paths", { count: Object.keys(document.paths).length }), t("overview.operations", { count: operations }), t("overview.schemas", { count: schemas }), "Bearer JWT / API key"].map((badge) => <span key={badge} className="rounded-full border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] px-3 py-1 text-xs font-medium">{badge}</span>)}
      </div>
      <DocSection id="base-url" title={sections["base-url"]}>
        <p>{t("overview.baseUrlText")} {content("baseUrl")}</p>
        <pre className="overflow-x-auto rounded-lg border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] p-4 font-mono text-sm">{apiDocsBaseUrl}</pre>
      </DocSection>
      <DocSection id="auth" title={sections.auth}>
        <p>{t("overview.authText")}</p>
        <Callout type="security">{t("overview.authCallout")}</Callout>
      </DocSection>
      <DocSection id="quickstart" title={sections.quickstart}>
        <Steps>
          <Step title={t("overview.loginTitle")}><p>{t("overview.loginText")} <code>Authorization: Bearer &lt;token&gt;</code></p></Step>
          <Step title={t("overview.callTitle")}><p>{t("overview.callText")}</p></Step>
          <Step title={t("overview.referenceTitle")}><p>{t("overview.referenceText")}</p></Step>
        </Steps>
      </DocSection>
      <DocSection id="errors" title={sections.errors}><p>{t("overview.errorsText")} <Link href="/documentation/api/errors" className="font-medium text-primary">{t("overview.errorsLink")}</Link>.</p></DocSection>
      <DocSection id="reference" title={sections.reference}>
        <RelatedLinks links={[
          { href: "/documentation/api/authentication", title: t("overview.authLink"), description: t("overview.authLinkText") },
          { href: "/documentation/api/reference", title: t("overview.referenceLink"), description: t("overview.referenceLinkText") },
          { href: "/documentation/api/errors", title: t("overview.errorsLink"), description: t("overview.errorsLinkText") },
          { href: "/documentation/auth", title: t("overview.sessionGuide"), description: t("overview.sessionGuideText") },
          { href: "/documentation/api-keys", title: t("overview.keyGuide"), description: t("overview.keyGuideText") },
        ]} />
        <Link href="/documentation/api/spec" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"><Code2 className="size-4" />{t("downloadSpec")}</Link>
      </DocSection>
    </DocArticle>
  )
}
