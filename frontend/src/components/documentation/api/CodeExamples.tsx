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

import { useState } from "react"
import { useTranslations } from "next-intl"
import type { ApiEndpoint, OpenApiOperation } from "@/lib/openapi-docs"
import { sampleRequestBody } from "@/lib/openapi-mock"
import CopyButton from "./CopyButton"

type Language = "curl" | "javascript"
function hasJsonBody(value: unknown) {
  const content = (value as { content?: Record<string, unknown> } | undefined)?.content
  return Boolean(content?.["application/json"])
}

function example(endpoint: ApiEndpoint, baseUrl: string, bodySample: string, language: Language) {
  const url = `${baseUrl.replace(/\/$/, "")}${endpoint.path}`
  const needsAuth = Boolean(endpoint.operation.security?.length)
  const hasBody = hasJsonBody(endpoint.operation.requestBody)
  if (language === "curl") {
    const lines = [`curl --request ${endpoint.method.toUpperCase()} \\\n  --url "${url}"`]
    if (needsAuth) lines.push(`  --header "Authorization: Bearer <access-token>"${hasBody ? " \\" : ""}`)
    if (hasBody) lines.push(`  --header "Content-Type: application/json" \\` + `\n  --data '${bodySample.replace(/\n\s*/g, " ")}'`)
    if (needsAuth || hasBody) lines[0] += " \\"
    return lines.join("\n")
  }
  const headers = [...(needsAuth ? ['Authorization: "Bearer <access-token>"'] : []), ...(hasBody ? ['"Content-Type": "application/json"'] : [])]
  const options = [`  method: "${endpoint.method.toUpperCase()}"`, ...(headers.length ? [`  headers: { ${headers.join(", ")} }`] : []), ...(hasBody ? [`  body: JSON.stringify(${bodySample.replace(/\n\s*/g, " ")})`] : [])]
  return [`const response = await fetch("${url}", {`, options.join(",\n"), "});", "", "const data = await response.json();"].join("\n")
}

function highlightedCode(code: string, language: Language) {
  const pattern = language === "javascript" ? /(\"[^\"\n]*\"|'[^'\n]*'|\b(?:const|await)\b|\b(?:fetch|json)\b|\b(?:method|headers|body)\b)/g : /(\"[^\"\n]*\"|'[^'\n]*'|\b(?:curl|--request|--url|--header|--data)\b)/g
  return code.split(pattern).map((token, index) => {
    const cls = token.startsWith("\"") || token.startsWith("'") ? "ov-code-token-string"
      : language === "javascript" && /^(const|await)$/.test(token) ? "ov-code-token-keyword"
      : language === "javascript" && /^(fetch|json)$/.test(token) ? "ov-code-token-function"
      : language === "javascript" && /^(method|headers|body)$/.test(token) ? "ov-code-token-property"
      : language === "curl" && /^(curl|--request|--url|--header|--data)$/.test(token) ? "ov-code-token-command" : undefined
    return token ? <span className={cls} key={`${index}-${token}`}>{token}</span> : null
  })
}

export default function CodeExamples({ endpoint, baseUrl, schemas }: { endpoint: ApiEndpoint; baseUrl: string; schemas: Record<string, unknown> }) {
  const t = useTranslations("DocumentationApi")
  const [language, setLanguage] = useState<Language>("curl")
  const operation = endpoint.operation as OpenApiOperation
  const bodySample = hasJsonBody(operation.requestBody) ? sampleRequestBody(operation.requestBody, { schemas }) ?? "{}" : "{}"
  const code = example(endpoint, baseUrl, bodySample, language)
  return <section className="ov-code-examples" aria-labelledby={`example-${endpoint.id}`}>
    <div className="ov-code-examples-header"><div><h3 id={`example-${endpoint.id}`} className="font-semibold">{t("codeExamples")}</h3><p className="ov-viewer-note">{t("mockNotice")}</p></div><CopyButton text={code} label={t("copy")} copiedLabel={t("copied")} /></div>
    <div className="ov-code-tabs" role="tablist" aria-label={t("codeExamples")}>{(["curl", "javascript"] as const).map((item) => <button key={item} type="button" role="tab" aria-selected={language === item} className={language === item ? "is-active" : ""} onClick={() => setLanguage(item)}>{t(item)}</button>)}</div>
    <div className="ov-code-scroll" tabIndex={0} aria-label={t("codeExamples")}><pre className="ov-code-block"><code>{highlightedCode(code, language)}</code></pre></div>
  </section>
}
