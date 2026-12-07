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

type Parameter = { name?: string; in?: string; description?: string; required?: boolean; schema?: { type?: string; format?: string; $ref?: string } }
type Props = { parameters: unknown[]; emptyLabel?: string; requiredLabel?: string }

function parameterType(parameter: Parameter) {
  const schema = parameter.schema
  if (!schema) return "unknown"
  if (schema.$ref) return schema.$ref.replace(/^#\/components\/schemas\//, "")
  if (schema.format && schema.format !== "uuid") return `${schema.type} (${schema.format})`
  return schema.type ?? "unknown"
}

export default function ParametersViewer({ parameters, emptyLabel = "This operation has no parameters.", requiredLabel = "Required" }: Props) {
  if (parameters.length === 0) return <p className="ov-viewer-empty">{emptyLabel}</p>
  return <ul className="ov-spine">{(parameters as Parameter[]).map((parameter, index) => <li key={`${parameter.name}-${parameter.in}-${index}`} className="ov-spine-row ov-spine-grid">
    <div><code className="ov-spine-name">{parameter.name ?? "—"}</code><div className="ov-spine-meta"><span className="ov-param-location">{parameter.in ?? "—"}</span><span className="ov-param-type">{parameterType(parameter)}</span>{parameter.required && <span className="ov-param-required">{requiredLabel}</span>}</div></div>
    <p className="ov-spine-description">{parameter.description ?? "—"}</p>
  </li>)}</ul>
}
