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

import { useMemo, useState, type FormEvent } from "react"
import { useTranslations } from "next-intl"
import type { ApiEndpoint } from "@/lib/openapi-docs"
import { happyPathStatus, mockForEndpoint, sampleRequestBody, type MockResponse } from "@/lib/openapi-mock"
import CopyButton from "./CopyButton"

type Parameter = { name?: string; in?: "query" | "path" | "header" | "cookie"; description?: string; required?: boolean }
type Props = { endpoint: ApiEndpoint; servers: string[]; schemas: Record<string, unknown> }


export default function ApiPlayground({ endpoint, servers, schemas }: Props) {
  const t = useTranslations("DocumentationApi")
  const parameters = ((endpoint.operation.parameters ?? []) as Parameter[]).filter((item) => item.name && ["query", "path", "header"].includes(item.in ?? ""))
  const bodySchema = endpoint.operation.requestBody as { content?: Record<string, unknown> } | undefined
  const hasBody = Boolean(bodySchema?.content?.["application/json"])
  const defaultStatus = happyPathStatus(endpoint.operation)
  const statusOptions = useMemo(() => Object.keys(endpoint.operation.responses ?? {}).filter((status) => Number.isFinite(Number(status))), [endpoint.operation.responses])
  const [statusChoice, setStatusChoice] = useState(defaultStatus ?? statusOptions[0] ?? "200")
  const [parameterValues, setParameterValues] = useState<Record<string, string>>({})
  const [body, setBody] = useState(hasBody ? sampleRequestBody(endpoint.operation.requestBody, { schemas }) ?? "{}" : "")
  const [response, setResponse] = useState<MockResponse | null>(null)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const baseUrl = servers[0]?.replace(/\/$/, "") ?? ""

  function sendRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setResponse(null)
    const missing = parameters.find((parameter) => parameter.in === "path" && !parameterValues[parameter.name ?? ""])
    if (missing) {
      setError(t("errorPathRequired", { name: missing.name ?? "" }))
      return
    }
    if (hasBody && body.trim()) {
      try { JSON.parse(body) } catch { setError(t("errorInvalidJson")); return }
    }
    setPending(true)
    window.setTimeout(() => {
      try {
        const mock = mockForEndpoint(endpoint, { schemas }, statusChoice, { parameterValues })
        if (!mock) setError(t("errorNoResponse"))
        else setResponse(mock)
      } catch {
        setError(t("errorCouldNotMock"))
      } finally { setPending(false) }
    }, 120)
  }


  return <section className="ov-api-playground" aria-labelledby={`playground-${endpoint.id}`}>
    <div className="ov-api-playground-header"><div><p className="ov-api-eyebrow">{t("localMockEyebrow")}</p><h3 id={`playground-${endpoint.id}`} className="font-semibold">{t("mockPlayground")}</h3></div><span className={`ov-method-chip ov-method-${endpoint.method}`}>{endpoint.method.toUpperCase()}</span></div>
    <form className="ov-api-playground-form" onSubmit={sendRequest}>
      <label className="ov-api-playground-field"><span>{t("targetMockOnly")}</span><code className="ov-playground-target w-full text-left min-h-[40px]">{`${baseUrl}${endpoint.path}`}</code></label>
      <label className="ov-api-playground-field"><span>{t("responseCode")}</span><select value={statusChoice} onChange={(event) => { setResponse(null); setStatusChoice(event.target.value) }}>{statusOptions.map((status) => <option key={status} value={status}>{status}{status === defaultStatus ? ` — ${t("defaultSuccess")}` : ""}</option>)}</select></label>
      {parameters.map((parameter) => { const name = parameter.name ?? ""; return <label key={`${parameter.in}-${name}`} className="ov-api-playground-field"><span>{name} <em>{parameter.in}{parameter.required ? ` · ${t("required")}` : ` · ${t("optional")}`}</em></span><input name={`mock-${parameter.in}-${name}`} autoComplete="off" value={parameterValues[name] ?? ""} required={parameter.in === "path" || parameter.required} onChange={(event) => setParameterValues((values) => ({ ...values, [name]: event.target.value }))} placeholder={parameter.description ?? name} /></label> })}
      {hasBody && <label className="ov-api-playground-field"><span>{t("request")} JSON</span><textarea value={body} spellCheck={false} onChange={(event) => setBody(event.target.value)} /> </label>}
      <div className="ov-api-playground-actions"><button type="submit" disabled={pending || statusOptions.length === 0}>{pending ? t("generatingMock") : t("sendMock")}</button><p>{t("mockNotice")}</p></div>
    </form>
    {error && <p className="ov-api-playground-error" role="alert">{error}</p>}
    {response && <div className="ov-api-playground-response" aria-live="polite"><div className="ov-api-playground-response-header"><h4>{t("response")}</h4><span className={response.status < 400 ? "is-success" : "is-error"}>{response.status} {response.statusText}</span></div><details><summary>{t("responseHeaders")}</summary><pre>{JSON.stringify(response.headers, null, 2)}</pre></details><pre>{response.body || t("noResponseContent")}</pre><CopyButton text={response.body} label={t("copyBody")} copiedLabel={t("copied")} /></div>}
  </section>
}
