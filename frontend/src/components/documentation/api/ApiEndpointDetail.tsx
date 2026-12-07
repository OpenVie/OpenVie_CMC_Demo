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

import { getTranslations } from "next-intl/server"
import { ArrowLeft, ArrowRight, LockKeyhole } from "lucide-react"
import ApiPlayground from "@/components/documentation/api/ApiPlayground"
import CodeExamples from "@/components/documentation/api/CodeExamples"
import ParametersViewer from "@/components/documentation/api/ParametersViewer"
import RequestResponseViewer from "@/components/documentation/api/RequestResponseViewer"
import SchemaViewer from "@/components/documentation/api/SchemaViewer"
import { Link } from "@/i18n/navigation"
import { endpointSlug, shortPath, tagSlug, type ApiEndpoint, type TagGroup } from "@/lib/openapi-docs"

type Props = {
  endpoint: ApiEndpoint
  groups: TagGroup[]
  schemas: Record<string, unknown>
  baseUrl: string
  securitySchemes: Record<string, unknown>
}

export async function ApiEndpointDetail({ endpoint, groups, schemas, baseUrl, securitySchemes }: Props) {
  const t = await getTranslations("DocumentationApi")
  const flatEndpoints = groups.flatMap((group) => group.endpoints)
  const index = flatEndpoints.findIndex((candidate) => candidate.id === endpoint.id)
  const previous = index > 0 ? flatEndpoints[index - 1] : null
  const next = index >= 0 && index < flatEndpoints.length - 1 ? flatEndpoints[index + 1] : null
  const tag = endpoint.operation.tags?.[0] ?? "Other"
  const secured = Boolean(endpoint.operation.security?.length)
  const securityNames = [...new Set((endpoint.operation.security ?? []).flatMap((requirement) => Object.keys(requirement)))]
  const parameters = endpoint.operation.parameters ?? []
  const responses = endpoint.operation.responses ?? {}

  return (
    <article className="min-w-0 space-y-8 pb-10">
      <nav aria-label={t("breadcrumbs")} className="flex flex-wrap items-center gap-2 text-sm text-[var(--ov-docs-muted)]">
        <Link href="/documentation/api/reference" className="hover:text-primary">{t("reference")}</Link><span aria-hidden="true">/</span><Link href={`/documentation/api/reference#group-${tagSlug(tag)}`} className="hover:text-primary">{tag}</Link><span aria-hidden="true">/</span><span className="text-[var(--ov-docs-text)]">{endpoint.operation.summary ?? endpoint.path}</span>
      </nav>

      <header className="space-y-4 border-b border-[var(--ov-docs-border)] pb-7">
        <div className="flex flex-wrap items-center gap-3"><span className={`ov-method-chip ov-method-${endpoint.method}`}>{endpoint.method.toUpperCase()}</span><code className="min-w-0 break-all text-lg font-semibold text-[var(--ov-docs-text)] sm:text-xl">{endpoint.path}</code></div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ov-docs-text)] sm:text-3xl">{endpoint.operation.summary ?? endpoint.path}</h1>
        {endpoint.operation.description && <p className="max-w-4xl whitespace-pre-line text-sm leading-7 text-[var(--ov-docs-muted)]">{endpoint.operation.description}</p>}
        <div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full border border-[var(--ov-docs-border)] px-2.5 py-1 text-[var(--ov-docs-muted)]">{tag}</span><span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ov-docs-border)] px-2.5 py-1 text-[var(--ov-docs-muted)]">{secured ? <><LockKeyhole aria-hidden="true" className="size-3.5" />{securityNames.includes("bearerAuth") ? t("bearerBadge") : t("requiresAuth")}</> : t("public")}</span></div>
      </header>

      <nav aria-label={t("endpointSections")} className="ov-reference-anchor-nav flex flex-wrap gap-x-4 gap-y-2 border-b border-[var(--ov-docs-border)] pb-4 text-xs text-[var(--ov-docs-muted)]">
        {[
          ["overview", t("sectionOverview")], ["authentication", t("authentication")], ["parameters", t("parameters")], ["request-body", t("requestBody")], ["responses", t("responses")], ["code-examples", t("codeExamples")], ["try-it", t("tryIt")], ...(Object.keys(schemas).length ? [["schemas", t("schemas")]] : []),
        ].map(([id, label]) => <a key={id} href={`#${id}`} className="hover:text-primary">{label}</a>)}
      </nav>

      <section id="overview" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl font-semibold text-[var(--ov-docs-text)]">{t("sectionOverview")}</h2>
        <p className="text-sm text-[var(--ov-docs-muted)]">{endpoint.method.toUpperCase()} <code>{shortPath(endpoint.path)}</code></p>
        {endpoint.operation.description && <p className="whitespace-pre-line text-sm leading-7 text-[var(--ov-docs-text)]">{endpoint.operation.description}</p>}
      </section>

      <section id="authentication" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl font-semibold text-[var(--ov-docs-text)]">{t("authentication")}</h2>
        {secured ? <div className="space-y-3 rounded-lg border border-[var(--ov-docs-border)] bg-[var(--ov-docs-surface)] p-4 text-sm"><p>{t("requiresAuth")}</p>{securityNames.map((name) => {
          const scheme = securitySchemes[name] as { type?: string; scheme?: string; description?: string; bearerFormat?: string } | undefined
          return <div key={name}><p className="font-mono font-semibold">{name}{scheme?.scheme ? ` (${scheme.scheme})` : ""}</p>{scheme?.description && <p className="mt-1 text-[var(--ov-docs-muted)]">{scheme.description}</p>}</div>
        })}<Link href="/documentation/api/authentication" className="inline-block font-medium text-primary">{t("authenticationGuide")}</Link></div> : <p className="text-sm text-[var(--ov-docs-muted)]">{t("public")}</p>}
      </section>

      <section id="parameters" className="scroll-mt-24 space-y-3"><h2 className="text-xl font-semibold text-[var(--ov-docs-text)]">{t("parameters")}</h2><ParametersViewer parameters={parameters} emptyLabel={t("emptyParameters")} requiredLabel={t("required")} /></section>
      <section id="request-body" className="scroll-mt-24 space-y-3"><h2 className="text-xl font-semibold text-[var(--ov-docs-text)]">{t("requestBody")}</h2><RequestResponseViewer requestBody={endpoint.operation.requestBody} responses={{}} schemas={schemas} mode="request" requestLabel={t("requestBody")} emptyRequestLabel={t("emptyRequest")} requiredLabel={t("required")} referenceLabel={t("referenceLabel")} emptyRequestContentLabel={t("noRequestContent")} exampleLabel={t("example")} optionalLabel={t("optional")} /></section>
      <section id="responses" className="scroll-mt-24 space-y-3"><h2 className="text-xl font-semibold text-[var(--ov-docs-text)]">{t("responses")}</h2><RequestResponseViewer responses={responses} schemas={schemas} mode="responses" responsesLabel={t("responses")} emptyResponseLabel={t("noResponseContent")} referenceLabel={t("referenceLabel")} exampleLabel={t("example")} openApiExampleLabel={t("openApiExample")} requiredLabel={t("required")} optionalLabel={t("optional")} /></section>
      <section id="code-examples" className="scroll-mt-24 space-y-3"><h2 className="text-xl font-semibold text-[var(--ov-docs-text)]">{t("codeExamples")}</h2><CodeExamples endpoint={endpoint} baseUrl={baseUrl} schemas={schemas} /></section>
      <section id="try-it" className="scroll-mt-24 space-y-3"><h2 className="text-xl font-semibold text-[var(--ov-docs-text)]">{t("tryIt")}</h2><ApiPlayground endpoint={endpoint} servers={[baseUrl]} schemas={schemas} /></section>
      {Object.keys(schemas).length > 0 && <section id="schemas" className="scroll-mt-24 space-y-4"><h2 className="text-xl font-semibold text-[var(--ov-docs-text)]">{t("schemas")}</h2>{Object.entries(schemas).map(([name, schema]) => <SchemaViewer key={name} name={name} schema={schema} schemas={schemas} exampleLabel={t("example")} requiredLabel={t("required")} optionalLabel={t("optional")} />)}</section>}

      <nav aria-label={t("endpointNavigation")} className="grid gap-3 border-t border-[var(--ov-docs-border)] pt-6 sm:grid-cols-2">
        {previous ? <Link href={`/documentation/api/reference/${endpointSlug(previous)}`} className="rounded-lg border border-[var(--ov-docs-border)] p-4 hover:border-primary/40"><span className="flex items-center gap-2 text-xs text-[var(--ov-docs-muted)]"><ArrowLeft aria-hidden="true" className="size-3.5" />{t("previousEndpoint")}</span><span className="mt-2 block truncate font-mono text-xs">{previous.method.toUpperCase()} {shortPath(previous.path)}</span><span className="mt-1 block truncate text-sm font-medium">{previous.operation.summary ?? previous.path}</span></Link> : <span />}
        {next && <Link href={`/documentation/api/reference/${endpointSlug(next)}`} className="rounded-lg border border-[var(--ov-docs-border)] p-4 text-right hover:border-primary/40"><span className="flex items-center justify-end gap-2 text-xs text-[var(--ov-docs-muted)]">{t("nextEndpoint")}<ArrowRight aria-hidden="true" className="size-3.5" /></span><span className="mt-2 block truncate font-mono text-xs">{next.method.toUpperCase()} {shortPath(next.path)}</span><span className="mt-1 block truncate text-sm font-medium">{next.operation.summary ?? next.path}</span></Link>}
      </nav>
    </article>
  )
}
