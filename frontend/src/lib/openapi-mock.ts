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

import { chooseHappyPathStatus, type ApiEndpoint, type OpenApiOperation } from "@/lib/openapi-docs"

type Schema = {
  $ref?: string; type?: string; format?: string; enum?: unknown[]; const?: unknown
  default?: unknown; example?: unknown; examples?: unknown; properties?: Record<string, Schema>
  allOf?: Schema[]; oneOf?: Schema[]; anyOf?: Schema[]
  additionalProperties?: Schema | true; required?: string[]; items?: Schema; minItems?: number
  minLength?: number; maxLength?: number; minimum?: number; maximum?: number; description?: string
}
type Schemas = Record<string, unknown>
type SchemasInput = { schemas?: Schemas | null }
type SampleContext = { rand: () => number; schemas: Schemas; depth: number }

function hashSeed(value: string) {
  let hash = 0x811c9dc5
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function choose<T>(values: T[], rand: () => number): T {
  return values[Math.floor(rand() * values.length) % values.length]
}

function clone(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value)) as unknown
}

function sample(schemaValue: unknown, context: SampleContext, name = ""): unknown {
  if (!schemaValue || typeof schemaValue !== "object") return {}
  const schema = schemaValue as Schema
  if (schema.$ref) {
    const referenced = context.schemas[schema.$ref.replace(/^#\/components\/schemas\//, "")]
    if (!referenced || context.depth > 6) return "00000000-0000-4000-a000-000000000000"
    return sample(referenced, { ...context, depth: context.depth + 1 }, name)
  }
  if (schema.example !== undefined) return clone(schema.example)
  if (schema.examples !== undefined) return clone(schema.examples)
  if (schema.const !== undefined) return clone(schema.const)
  if (schema.default !== undefined) return clone(schema.default)
  if (schema.enum?.length) return clone(choose(schema.enum, context.rand))
  if (schema.oneOf?.length || schema.anyOf?.length) return sample(choose(schema.oneOf ?? schema.anyOf ?? [], context.rand), { ...context, depth: context.depth + 1 }, name)
  if (schema.allOf?.length) {
    return schema.allOf.reduce<Record<string, unknown>>((combined, part) => {
      const value = sample(part, { ...context, depth: context.depth + 1 }, name)
      return value && typeof value === "object" && !Array.isArray(value) ? { ...combined, ...value } : combined
    }, {})
  }
  switch (schema.type) {
    case "object": {
      const out: Record<string, unknown> = {}
      const required = new Set(schema.required ?? [])
      for (const [key, property] of Object.entries(schema.properties ?? {})) {
        if (context.depth >= 3 && !required.has(key) && !["string", "number", "integer", "boolean"].includes(property.type ?? "")) continue
        out[key] = sample(property, { ...context, depth: context.depth + 1 }, key)
      }
      if (schema.additionalProperties && Object.keys(out).length === 0) {
        const valueSchema = schema.additionalProperties === true ? { type: "string" } : schema.additionalProperties
        return { alpha: sample(valueSchema, { ...context, depth: context.depth + 1 }) }
      }
      return out
    }
    case "array": return Array.from({ length: Math.max(1, Math.min(schema.minItems ?? 1, 3)) }, () => sample(schema.items ?? { type: "string" }, { ...context, depth: context.depth + 1 }, name))
    case "integer":
    case "number": {
      const min = schema.minimum ?? 0
      const max = schema.maximum ?? min + 100
      const value = min + context.rand() * (max - min)
      return schema.type === "integer" ? Math.round(value) : Number(value.toFixed(2))
    }
    case "boolean": return true
    case "string": {
      if (schema.format === "uuid") return "a9b8c7d6-e5f4-4123-a456-426614174000"
      if (schema.format === "date-time") return "2026-01-15T10:30:00.000Z"
      if (schema.format === "date") return "2026-01-15"
      if (schema.format === "email") return "user@example.com"
      if (schema.format === "uri" || schema.format === "url") return "https://example.com/resource"
      const values: Record<string, string> = { email: "user@example.com", name: "Example", fullname: "Example User", id: "resource-123", status: "active", message: "Example response" }
      const value = values[name.toLowerCase().replace(/[_-]/g, "")] ?? `Example ${name || "value"}`
      return schema.maxLength ? value.slice(0, schema.maxLength) : value
    }
    default:
      if (schema.properties) return sample({ ...schema, type: "object" }, context, name)
      if (schema.items) return sample({ ...schema, type: "array" }, context, name)
      return null
  }
}

type Media = { schema?: unknown; example?: unknown; examples?: Record<string, { value?: unknown }> }
function pickMedia(content?: Record<string, Media>): Media | null {
  if (!content) return null
  return content["application/json"] ?? content["*/*"] ?? Object.values(content).find((entry) => entry.schema || entry.example !== undefined || entry.examples) ?? null
}

export function generateSample(schema: unknown, schemas: Schemas, seedName: string): unknown {
  return sample(schema, { rand: random(hashSeed(seedName)), schemas, depth: 0 }, seedName)
}

export function sampleRequestBody(requestBody: unknown, input: SchemasInput): string | null {
  const content = (requestBody as { content?: Record<string, Media> } | undefined)?.content
  const media = pickMedia(content)
  if (!media) return null
  if (media.examples && Object.keys(media.examples).length) return JSON.stringify(clone(Object.values(media.examples)[0]?.value ?? {}), null, 2)
  if (media.example !== undefined) return JSON.stringify(clone(media.example), null, 2)
  return JSON.stringify(generateSample(media.schema ?? {}, input.schemas ?? {}, "request-body"), null, 2)
}

export interface MockResponse {
  status: number
  statusText: string
  headers: Record<string, string>
  body: string
  statusOptions: string[]
}
export interface MockOptions { parameterValues?: Record<string, string> }

function statusText(status: number) {
  const labels: Record<number, string> = { 200: "OK", 201: "Created", 202: "Accepted", 204: "No Content", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 409: "Conflict", 412: "Precondition Failed", 422: "Unprocessable Content", 429: "Too Many Requests", 500: "Internal Server Error", 502: "Bad Gateway", 503: "Service Unavailable" }
  return labels[status] ?? "Response"
}

export function happyPathStatus(operation: OpenApiOperation): string | null {
  return chooseHappyPathStatus(operation.responses)
}

export function buildMockResponse(operation: OpenApiOperation, input: SchemasInput, status: string, options: MockOptions = {}): MockResponse | null {
  const response = operation.responses?.[status] as { content?: Record<string, Media> } | undefined
  if (!response) return null
  const media = pickMedia(response.content)
  const operationId = operation.operationId ?? status
  let body: unknown
  if (media?.examples && Object.keys(media.examples).length) body = clone(Object.values(media.examples)[0]?.value ?? {})
  else if (media?.example !== undefined) body = clone(media.example)
  else if (media?.schema) body = sample(media.schema, { rand: random(hashSeed(`${status}:${operationId}`)), schemas: input.schemas ?? {}, depth: 0 })
  if (body && typeof body === "object" && options.parameterValues) {
    for (const [name, value] of Object.entries(options.parameterValues)) {
      if (value && name in body && name !== "password") (body as Record<string, unknown>)[name] = value
    }
  }
  const code = Number(status) || 200
  return {
    status: code,
    statusText: statusText(code),
    headers: { "content-type": "application/json", "x-openvie-mock": "static", "cache-control": "no-store" },
    body: body === undefined || code === 204 ? "" : JSON.stringify(body, null, 2),
    statusOptions: Object.keys(operation.responses ?? {}).filter((key) => Number.isFinite(Number(key))),
  }
}

export function mockForEndpoint(endpoint: Pick<ApiEndpoint, "id" | "method" | "path" | "operation">, input: SchemasInput, status: string | null, options: MockOptions = {}) {
  const target = status ?? happyPathStatus(endpoint.operation)
  return target ? buildMockResponse(endpoint.operation, input, target, options) : null
}
