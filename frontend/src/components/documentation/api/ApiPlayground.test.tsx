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

import { fireEvent, render, screen } from "@testing-library/react"
import { NextIntlClientProvider } from "next-intl"
import { afterEach, describe, expect, it, vi } from "vitest"
import ApiPlayground from "@/components/documentation/api/ApiPlayground"
import type { ApiEndpoint } from "@/lib/openapi-docs"

const endpoint: ApiEndpoint = {
  id: "get:/api/v1/items/{item_id}",
  method: "get",
  path: "/api/v1/items/{item_id}",
  operation: {
    operationId: "getItem",
    parameters: [{ name: "item_id", in: "path", required: true, schema: { type: "string" } }],
    responses: {
      "200": {
        description: "OK",
        content: { "application/json": { schema: { type: "object", required: ["id"], properties: { id: { type: "string" } } } } },
      },
    },
  },
}

const messages = {
  DocumentationApi: {
    required: "Required",
    optional: "Optional",
    request: "Request",
    sendMock: "Send mock",
    mockNotice: "Generated locally from the specification.",
    response: "Response",
    responseHeaders: "Response headers",
    noResponseContent: "No content",
    copyBody: "Copy body",
    copied: "Copied",
    localMockEyebrow: "Try it · local mock",
    mockPlayground: "Mock playground",
    targetMockOnly: "Target · mock only",
    responseCode: "Response code",
    defaultSuccess: "default success",
    generatingMock: "Generating mock…",
    errorPathRequired: "Enter path parameter {name}.",
    errorInvalidJson: "Invalid JSON.",
    errorNoResponse: "No documented response.",
    errorCouldNotMock: "Could not generate mock.",
  },
}

afterEach(() => vi.unstubAllGlobals())

describe("ApiPlayground", () => {
  it("renders a local schema mock without making a network request", async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ApiPlayground endpoint={endpoint} servers={["https://api.example.test"]} schemas={{}} />
      </NextIntlClientProvider>,
    )

    fireEvent.change(screen.getByRole("textbox", { name: /item_id/i }), { target: { value: "item-42" } })
    fireEvent.click(screen.getByRole("button", { name: "Send mock" }))

    expect(await screen.findByText(/"id": "resource-123"/)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
