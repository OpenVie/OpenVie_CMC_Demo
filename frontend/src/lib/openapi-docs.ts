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

import { publicConfig } from "@/lib/public-config"

export const HTTP_METHODS = ["get", "post", "put", "patch", "delete", "head", "options", "trace"] as const

export type HttpMethod = (typeof HTTP_METHODS)[number]

export interface OpenApiOperation {
  summary?: string
  description?: string
  tags?: string[]
  operationId?: string
  parameters?: unknown[]
  requestBody?: unknown
  responses?: Record<string, unknown>
  security?: Array<Record<string, string[]>>
}

export interface OpenApiDocument {
  openapi: string
  info: { title: string; version?: string; description?: string }
  paths: Record<string, Record<string, unknown>>
  tags?: Array<{ name: string; description?: string }>
  servers?: Array<{ url: string }>
  components?: {
    schemas?: Record<string, unknown>
    securitySchemes?: Record<string, unknown>
  }
  security?: Array<Record<string, string[]>>
}

export interface ApiEndpoint {
  id: string
  method: HttpMethod
  path: string
  operation: OpenApiOperation
}

export interface TagGroup {
  tag: string
  description?: string
  endpoints: ApiEndpoint[]
}

export function extractEndpoints(document: OpenApiDocument): ApiEndpoint[] {
  const endpoints: ApiEndpoint[] = []
  for (const [path, pathItem] of Object.entries(document.paths)) {
    for (const method of HTTP_METHODS) {
      const operation = pathItem[method]
      if (operation && typeof operation === "object") {
        endpoints.push({ id: `${method}:${path}`, method, path, operation: operation as OpenApiOperation })
      }
    }
  }
  return endpoints
}

export function statusPriority(status: string): number {
  const numeric = Number(status)
  if (Number.isNaN(numeric)) return 900
  if (numeric < 300) return numeric === 200 ? 0 : numeric
  return 500 + numeric
}

export function chooseHappyPathStatus(responses: Record<string, unknown> | undefined): string | null {
  if (!responses) return null
  const statuses = Object.keys(responses)
    .filter((status) => Number.isFinite(Number(status)))
    .sort((first, second) => statusPriority(first) - statusPriority(second))
  return statuses.find((status) => Number(status) < 300) ?? statuses[0] ?? null
}

export function shortPath(path: string): string {
  return path.replace(/^\/api\/v1\//, "/")
}

export function groupEndpointsByTag(endpoints: ApiEndpoint[], document: OpenApiDocument): TagGroup[] {
  const groups = new Map<string, TagGroup>(
    (document.tags ?? []).map(({ name, description }) => [name, { tag: name, description, endpoints: [] }]),
  )
  for (const endpoint of endpoints) {
    const tag = endpoint.operation.tags?.[0]
    if (tag) {
      if (!groups.has(tag)) groups.set(tag, { tag, endpoints: [] })
      groups.get(tag)!.endpoints.push(endpoint)
      continue
    }
    if (!groups.has("__other__")) groups.set("__other__", { tag: "__other__", endpoints: [] })
    groups.get("__other__")!.endpoints.push(endpoint)
  }
  return [...groups.values()].filter((group) => group.endpoints.length > 0)
}

export function documentedServers(document: OpenApiDocument): string[] {
  const servers = document.servers?.map(({ url }) => url).filter((url) => /^https?:\/\//.test(url)) ?? []
  return servers.length ? servers : [document.servers?.[0]?.url ?? "http://localhost:8080"]
}

export function tagSlug(tag: string): string {
  return tag
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "group"
}

export function endpointSlug(endpoint: Pick<ApiEndpoint, "id">): string {
  return endpoint.id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
}

export function findEndpointBySlug(endpoints: ApiEndpoint[], slug: string): ApiEndpoint | undefined {
  return endpoints.find((endpoint) => endpointSlug(endpoint) === slug)
}

export function collectReachableSchemas(operation: OpenApiOperation, allSchemas: Record<string, unknown>): Record<string, unknown> {
  const reachable: Record<string, unknown> = {}
  const visited = new Set<string>()
  const visit = (value: unknown): void => {
    if (!value || typeof value !== "object") return
    if (Array.isArray(value)) {
      value.forEach(visit)
      return
    }
    const object = value as Record<string, unknown>
    const reference = object.$ref
    if (typeof reference === "string" && reference.startsWith("#/components/schemas/")) {
      const name = reference.slice("#/components/schemas/".length)
      if (!visited.has(name) && Object.hasOwn(allSchemas, name)) {
        visited.add(name)
        reachable[name] = allSchemas[name]
        visit(allSchemas[name])
      }
    }
    Object.values(object).forEach(visit)
  }
  visit(operation)
  return reachable
}

export const apiDocsBaseUrl = (process.env.NEXT_PUBLIC_API_DOCS_BASE_URL ?? publicConfig.siteUrl).replace(/\/$/, "")
