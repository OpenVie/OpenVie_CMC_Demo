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

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

import viMessages from "../../../../../messages/vi.json";
import RegisterOrgPage from "@/app/[locale]/(auth)/register-org/page";

const replace = vi.fn();
const setAuth = vi.fn();
const registerOrgApi = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock("@/components/providers/StoreProvider", () => ({
  useAuthStore: (selector: (s: { setAuth: typeof setAuth }) => unknown) =>
    selector({ setAuth }),
}));

vi.mock("@/lib/auth-api", () => ({
  registerOrgApi: (...args: unknown[]) => registerOrgApi(...args),
  authApiErrorMessage: (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback,
}));

beforeEach(() => {
  replace.mockClear();
  setAuth.mockClear();
  registerOrgApi.mockReset();
});

describe("RegisterOrgPage", () => {
  it("submits organization details, stores session, and navigates into the console", async () => {
    const authResponse = {
      accessToken: "jwt-token-123",
      tokenType: "Bearer",
      expiresIn: 900,
      user: {
        userId: "u-1",
        orgId: "o-1",
        activeWorkspaceId: "w-1",
        fullName: "Nguyen Van A",
        email: "owner@acme.vn",
        orgRole: "ORG_OWNER",
        workspaceRole: "WORKSPACE_ADMIN",
        mustChangePassword: false,
      },
    };
    registerOrgApi.mockResolvedValue(authResponse);

    render(
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <RegisterOrgPage />
      </NextIntlClientProvider>,
    );

    fireEvent.change(screen.getByLabelText(/Tên organization/i), {
      target: { value: "Cong ty Acme" },
    });
    fireEvent.change(screen.getByLabelText(/Họ và tên/i), {
      target: { value: "Nguyen Van A" },
    });
    fireEvent.change(screen.getByLabelText(/^Email$/i), {
      target: { value: "owner@acme.vn" },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu$/i), {
      target: { value: "StrongOrgPass#2026" },
    });
    fireEvent.change(screen.getByLabelText(/Xác nhận mật khẩu/i), {
      target: { value: "StrongOrgPass#2026" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Tạo organization dùng thử/i }),
    );

    await waitFor(() => {
      expect(registerOrgApi).toHaveBeenCalledWith({
        organizationName: "Cong ty Acme",
        fullName: "Nguyen Van A",
        email: "owner@acme.vn",
        password: "StrongOrgPass#2026",
      });
      expect(setAuth).toHaveBeenCalledWith(
        authResponse.user,
        authResponse.accessToken,
      );
      expect(replace).toHaveBeenCalledWith("/");
    });
  });
});
