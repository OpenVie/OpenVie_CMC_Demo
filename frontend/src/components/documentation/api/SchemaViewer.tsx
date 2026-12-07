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

import { generateSample } from "@/lib/openapi-mock"

type Schema = { type?: string; format?: string; description?: string; $ref?: string; items?: Schema; properties?: Record<string, Schema>; required?: string[]; enum?: unknown[] }
type Props = { name: string; schema: unknown; schemas: Record<string, unknown>; exampleLabel?: string; requiredLabel?: string; optionalLabel?: string }
type Field = { name: string; type: string; required: boolean; description?: string }

function getFields(schema: Schema): Field[] {
  if (schema.$ref || !schema.properties) return []
  const required = new Set(schema.required ?? [])
  return Object.entries(schema.properties).map(([name, value]) => ({
    name,
    type: value.$ref?.replace(/^#\/components\/schemas\//, "") ?? value.format ?? value.type ?? "unknown",
    required: required.has(name),
    description: value.description,
  }))
}

export default function SchemaViewer({ name, schema, schemas, exampleLabel = "Example", requiredLabel = "Required", optionalLabel = "Optional" }: Props) {
  const value = schema as Schema
  const json = JSON.stringify(generateSample(schema, schemas, name), null, 2)
  const fields = getFields(value)
  return <div className="ov-schema-viewer space-y-3">
    <div className="ov-json-block"><div className="ov-json-head"><code>{name}</code><span className="ov-json-note">{exampleLabel}</span></div><pre className="ov-json-code"><code>{json}</code></pre></div>
    {fields.length > 0 && <ul className="ov-spine">{fields.map((field) => <li key={field.name} className="ov-spine-row ov-spine-grid"><div><code className="ov-spine-name">{field.name}</code><div className="ov-spine-meta"><span className="ov-param-type">{field.type}</span><span className="ov-param-required">{field.required ? requiredLabel : optionalLabel}</span></div></div><p className="ov-spine-description">{field.description ?? "—"}</p></li>)}</ul>}
  </div>
}
