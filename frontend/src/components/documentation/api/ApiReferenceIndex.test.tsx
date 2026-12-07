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

import { createElement, type AnchorHTMLAttributes } from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import { NextIntlClientProvider } from "next-intl"
import { describe, expect, it, vi } from "vitest"
import { ApiReferenceIndex } from "@/components/documentation/api/ApiReferenceIndex"
import type { TagGroup } from "@/lib/openapi-docs"

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => createElement("a", { href, ...props }, children),
}))

const messages = { DocumentationApi: {
  searchPlaceholder: "Search path, summary, or description…", method: "Method", tag: "Tag", allMethods: "All methods", allTags: "All tags", clearFilters: "Clear filters", resultCount: "{count} operations", noResults: "No operations match these filters.", public: "Public", requiresAuth: "Authentication required",
} }
const groups: TagGroup[] = [
  { tag: "Documents", endpoints: [
    { id: "get:/api/v1/documents", method: "get", path: "/api/v1/documents", operation: { summary: "List documents", tags: ["Documents"] } },
    { id: "post:/api/v1/documents", method: "post", path: "/api/v1/documents", operation: { summary: "Create document", tags: ["Documents"], security: [{ bearerAuth: [] }] } },
  ] },
  { tag: "Chat", endpoints: [
    { id: "get:/api/v1/chat/sessions", method: "get", path: "/api/v1/chat/sessions", operation: { summary: "List chat sessions", tags: ["Chat"] } },
  ] },
]

function renderIndex() {
  return render(<NextIntlClientProvider locale="en" messages={messages}><ApiReferenceIndex groups={groups} /></NextIntlClientProvider>)
}

describe("ApiReferenceIndex", () => {
  it("links endpoints to their individual routes", () => {
    renderIndex()
    expect(screen.getByRole("link", { name: /GET.*List documents/ })).toHaveAttribute("href", "/documentation/api/reference/get-api-v1-documents")
  })

  it("filters by query and method, clears filters, and shows empty state", () => {
    renderIndex()
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "documents" } })
    expect(screen.getByRole("link", { name: /List documents/ })).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: /List chat sessions/ })).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText("Method"), { target: { value: "get" } })
    expect(screen.queryByRole("link", { name: /Create document/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }))
    expect(screen.getByRole("link", { name: /Create document/ })).toBeInTheDocument()
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "not-found" } })
    expect(screen.getByText("No operations match these filters.")).toBeInTheDocument()
  })
})
