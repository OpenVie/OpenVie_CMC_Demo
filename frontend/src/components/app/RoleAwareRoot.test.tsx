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

import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { RoleAwareRoot } from "@/components/app/RoleAwareRoot"
import { useTokenRehydration } from "@/hooks/useTokenRehydration"

vi.mock("@/hooks/useTokenRehydration", () => ({
  useTokenRehydration: vi.fn(),
}))

vi.mock("@/components/chat/ChatPlayground", () => ({
  default: () => <div data-testid="chat-playground" />,
}))

vi.mock("@/components/landing/LandingPage", () => ({
  LandingPage: () => <div data-testid="landing-page" />,
}))

const mockedStatus = vi.mocked(useTokenRehydration)

beforeEach(() => {
  window.localStorage.clear()
})

describe("RoleAwareRoot", () => {
  it("renders the public DX-OS landing page for unauthenticated visitors without redirecting", () => {
    mockedStatus.mockReturnValue("unauthenticated")

    render(<RoleAwareRoot />)

    expect(screen.getByTestId("landing-page")).toBeInTheDocument()
    expect(screen.queryByTestId("chat-playground")).not.toBeInTheDocument()
  })

  it("renders a loading screen while rehydrating the session", () => {
    mockedStatus.mockReturnValue("rehydrating")

    render(<RoleAwareRoot />)

    expect(screen.queryByTestId("landing-page")).not.toBeInTheDocument()
    expect(screen.queryByTestId("chat-playground")).not.toBeInTheDocument()
  })

  it("renders the chat console directly for authenticated users", () => {
    mockedStatus.mockReturnValue("authenticated")

    render(<RoleAwareRoot />)

    expect(screen.getByTestId("chat-playground")).toBeInTheDocument()
    expect(screen.queryByTestId("landing-page")).not.toBeInTheDocument()
  })
})
