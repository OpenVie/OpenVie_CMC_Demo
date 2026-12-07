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

import SchemaViewer from "./SchemaViewer"
import { sampleRequestBody } from "@/lib/openapi-mock"

type Media = { schema?: unknown; example?: unknown; examples?: Record<string, { value?: unknown }> }
type RequestBody = { description?: string; required?: boolean; content?: Record<string, Media>; $ref?: string }
type Response = { description?: string; content?: Record<string, Media>; $ref?: string }
type Props = { requestBody?: unknown; responses?: Record<string, unknown>; schemas: Record<string, unknown>; mode?: "request" | "responses" | "all"; requestLabel?: string; responsesLabel?: string; emptyRequestLabel?: string; requiredLabel?: string; emptyResponseLabel?: string; referenceLabel?: string; emptyRequestContentLabel?: string; exampleLabel?: string; openApiExampleLabel?: string; optionalLabel?: string }

function JsonBlock({ title, note, code, emptyLabel }: { title: string; note?: string; code: string; emptyLabel: string }) {
  const empty = !code || code === "{}" || code === "null"
  return <div className="ov-json-block"><div className="ov-json-head"><span>{title}</span>{note && <span className="ov-json-note">{note}</span>}</div><pre className={`ov-json-code${empty ? " ov-json-empty" : ""}`}><code>{empty ? emptyLabel : code}</code></pre></div>
}

function statusKind(status: string) {
  if (status.startsWith("2")) return "success"
  if (status.startsWith("4")) return "warn"
  return "error"
}

export default function RequestResponseViewer({ requestBody, responses, schemas, mode = "all", requestLabel = "Request body", responsesLabel = "Responses", emptyRequestLabel = "This operation has no request body.", requiredLabel = "Required", emptyResponseLabel = "Response has no content.", referenceLabel = "Reference", emptyRequestContentLabel = "No request body content.", exampleLabel = "Example", openApiExampleLabel = "OpenAPI example", optionalLabel = "Optional" }: Props) {
  const body = requestBody as RequestBody | undefined
  const sample = mode !== "responses" && body && !body.$ref ? sampleRequestBody(body, { schemas }) : null
  return <div className="space-y-8">
    {mode !== "responses" && <section className="space-y-3"><h3 className="ov-viewer-title">{requestLabel}</h3>
      {!body ? <p className="ov-viewer-empty">{emptyRequestLabel}</p> : body.$ref ? <p className="ov-viewer-empty">{referenceLabel}: <code>{body.$ref.replace(/^#\/components\/schemas\//, "Schema ")}</code></p> : <>{body.description && <p className="ov-viewer-note">{body.description}</p>}<JsonBlock title={requestLabel} note={body.required ? requiredLabel : Object.keys(body.content ?? {})[0] ?? optionalLabel} code={sample ?? "{}"} emptyLabel={emptyRequestContentLabel} /></>}
    </section>}
    {mode !== "request" && <section className="space-y-3"><h3 className="ov-viewer-title">{responsesLabel}</h3>
      {Object.entries(responses ?? {}).map(([status, raw]) => {
        const response = raw as Response
        if (response.$ref) return <div key={status} className="ov-status-row"><span className={`ov-status-chip ov-status-${statusKind(status)}`}>{status}</span><span className="ov-spine-description">{referenceLabel}: <code>{response.$ref.replace(/^#\/components\/schemas\//, "Schema ")}</code></span></div>
        const content = response.content
        const media = content && Object.values(content)[0]
        return <details key={status} className="ov-response-details"><summary className="ov-status-row ov-status-summary"><span className={`ov-status-chip ov-status-${statusKind(status)}`}>{status}</span><span className="ov-spine-description">{response.description ?? "—"}</span><span className="ov-status-caret" aria-hidden="true">›</span></summary><div className="ov-response-body">
          {!media ? <p className="ov-viewer-empty">{emptyResponseLabel}</p> : media.examples && Object.keys(media.examples).length ? <JsonBlock title={`${exampleLabel} ${status}`} note={openApiExampleLabel} code={JSON.stringify(Object.values(media.examples)[0]?.value, null, 2) ?? ""} emptyLabel={emptyResponseLabel} /> : media.example !== undefined ? <JsonBlock title={`${exampleLabel} ${status}`} note={openApiExampleLabel} code={JSON.stringify(media.example, null, 2) ?? ""} emptyLabel={emptyResponseLabel} /> : media.schema ? <SchemaViewer name={`Response ${status}`} schema={media.schema} schemas={schemas} exampleLabel={exampleLabel} requiredLabel={requiredLabel} optionalLabel={optionalLabel} /> : <JsonBlock title={`${responsesLabel} ${status}`} code="" emptyLabel={emptyResponseLabel} />}
        </div></details>
      })}
    </section>}
  </div>
}
