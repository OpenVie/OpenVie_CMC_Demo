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
import { notFound } from "next/navigation"
import { ApiEndpointDetail } from "@/components/documentation/api/ApiEndpointDetail"
import { ApiReferenceFrame } from "@/components/documentation/api/ApiReferenceFrame"
import spec from "@/data/openapi.json"
import { apiDocsBaseUrl, collectReachableSchemas, endpointSlug, extractEndpoints, findEndpointBySlug, groupEndpointsByTag, type OpenApiDocument } from "@/lib/openapi-docs"

type PageProps = { params: Promise<{ endpoint: string }> }

const document = spec as OpenApiDocument
const endpoints = extractEndpoints(document)
const groups = groupEndpointsByTag(endpoints, document)

export function generateStaticParams() {
  return endpoints.map((endpoint) => ({ endpoint: endpointSlug(endpoint) }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { endpoint: slug } = await params
  const endpoint = findEndpointBySlug(endpoints, slug)
  if (!endpoint) return { title: "API reference" }
  return {
    title: `${endpoint.operation.summary ?? endpoint.path} — API reference`,
    description: `${endpoint.method.toUpperCase()} ${endpoint.path}`,
  }
}

export default async function ApiEndpointPage({ params }: PageProps) {
  const { endpoint: slug } = await params
  const endpoint = findEndpointBySlug(endpoints, slug)
  if (!endpoint) notFound()

  const schemas = collectReachableSchemas(endpoint.operation, document.components?.schemas ?? {})
  const securitySchemes = document.components?.securitySchemes ?? {}

  return (
    <ApiReferenceFrame groups={groups} activeEndpoint={endpointSlug(endpoint)}>
      <ApiEndpointDetail endpoint={endpoint} groups={groups} schemas={schemas} baseUrl={apiDocsBaseUrl} securitySchemes={securitySchemes} />
    </ApiReferenceFrame>
  )
}
