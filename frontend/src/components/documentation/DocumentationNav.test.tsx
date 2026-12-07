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
import { DocumentationNav } from "@/components/documentation/DocumentationNav"
import { getDocumentationPages } from "@/lib/documentation"

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) =>
    createElement("a", { href, ...props }, children),
}))
const messages = { DocumentationShell: { navigation: "Documentation navigation" } }

function renderNavigation(pathname: string) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <DocumentationNav pages={getDocumentationPages("en")} pathname={pathname} />
    </NextIntlClientProvider>,
  )
}

describe("DocumentationNav", () => {
  it("opens and activates the API reference group for an endpoint route", () => {
    renderNavigation("/documentation/api/reference/get-api-v1-documents")
    expect(screen.getByRole("button", { name: "API" })).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("link", { name: "API reference" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("button", { name: "Start here" })).toHaveAttribute("aria-expanded", "false")
  })

  it("toggles groups independently", () => {
    renderNavigation("/documentation/api/reference")
    const startGroup = screen.getByRole("button", { name: "Start here" })
    fireEvent.click(startGroup)
    expect(startGroup).toHaveAttribute("aria-expanded", "true")
    fireEvent.click(startGroup)
    expect(startGroup).toHaveAttribute("aria-expanded", "false")
    expect(screen.getByRole("button", { name: "API" })).toHaveAttribute("aria-expanded", "true")
  })
})
