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

import { describe, expect, it } from "vitest"
import spec from "@/data/openapi.json"
import {
  chooseHappyPathStatus,
  collectReachableSchemas,
  endpointSlug,
  extractEndpoints,
  findEndpointBySlug,
  groupEndpointsByTag,
  tagSlug,
  type OpenApiDocument,
} from "@/lib/openapi-docs"

const document = spec as OpenApiDocument

describe("OpenAPI documentation model", () => {
  const endpoints = extractEndpoints(document)

  it("matches the captured demo specification", () => {
    expect(endpoints).toHaveLength(157)
    expect(Object.keys(document.paths)).toHaveLength(133)
    expect(Object.keys(document.components?.schemas ?? {})).toHaveLength(115)
    expect(groupEndpointsByTag(endpoints, document)).toHaveLength(19)
    expect(new Set(endpoints.map(endpointSlug)).size).toBe(endpoints.length)
  })

  it("finds the document listing endpoint by route slug", () => {
    const endpoint = findEndpointBySlug(endpoints, "get-api-v1-documents")
    expect(endpoint).toMatchObject({ method: "get", path: "/api/v1/documents" })
  })

  it("normalizes tags and chooses the preferred success response", () => {
    expect(tagSlug("Chatbot & Trò chuyện")).toBe("chatbot-tro-chuyen")
    expect(chooseHappyPathStatus({ "201": {}, "200": {}, "400": {} })).toBe("200")
  })

  it("collects referenced schemas recursively without unrelated schemas", () => {
    const schemas = {
      Parent: { type: "object", properties: { child: { $ref: "#/components/schemas/Child" } } },
      Child: { type: "string" },
      Unused: { type: "boolean" },
    }
    expect(collectReachableSchemas({ requestBody: { $ref: "#/components/schemas/Parent" } }, schemas)).toEqual({
      Parent: schemas.Parent,
      Child: schemas.Child,
    })
  })
})
