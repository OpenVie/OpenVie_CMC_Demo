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

import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

import viMessages from "../../../messages/vi.json";
import enMessages from "../../../messages/en.json";
import { LandingPage } from "@/components/landing/LandingPage";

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
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/",
}));

vi.mock("@/components/i18n/LanguageSwitcher", () => ({
  LanguageSwitcher: () => (
    <button type="button" data-testid="language-switcher">
      VI
    </button>
  ),
}));

describe("LandingPage", () => {
  it("renders landing CTAs, language switcher, and the demo video", () => {
    const { container } = render(
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <LandingPage />
      </NextIntlClientProvider>,
    );

    expect(
      screen.getAllByRole("link", { name: /Tạo organization/i }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: /Đăng nhập/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByTestId("language-switcher")).toBeInTheDocument();

    const registerLinks = screen.getAllByRole("link", {
      name: /Tạo organization/i,
    });
    expect(registerLinks[0]).toHaveAttribute("href", "/register-org");

    const video = container.querySelector("video");
    expect(video).toBeInTheDocument();
    expect(video).toHaveAttribute("aria-label", "Video demo OpenVie");
    expect(video?.querySelector("source")).toHaveAttribute(
      "src",
      "/headless-demo.mp4",
    );
  });

  it("renders the nine app cards and the exact composer graph", () => {
    render(
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <LandingPage />
      </NextIntlClientProvider>,
    );

    expect(screen.getAllByTestId("bizapp-card")).toHaveLength(9);
    expect(screen.getByText("Yêu cầu hỗ trợ nội bộ")).toBeInTheDocument();

    const external = screen.getByTestId("composer-node-external");
    expect(external).toHaveTextContent("External API");
    expect(external).toHaveTextContent("mqttBlockId");
    expect(external).toHaveTextContent("MQTT topic configured");

    const devices = screen.getByTestId("composer-node-devices");
    expect(devices).toHaveTextContent("devices");
    expect(devices).toHaveTextContent("location");

    const report = screen.getByTestId("composer-node-report");
    expect(report).toHaveTextContent("Report");
    expect(report).toHaveTextContent("report2");

    const readings = screen.getByTestId("composer-node-readings");
    expect(readings).toHaveTextContent("Sensor Readings");
    expect(readings).toHaveTextContent("reported_at");

    expect(screen.getAllByText("every PT1M").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText("nhiệt độ trung bình theo thiết bị").length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Manifest is valid")).toBeInTheDocument();
  });

  it("switches between the canvas and a copyable manifest", () => {
    render(
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <LandingPage />
      </NextIntlClientProvider>,
    );

    fireEvent.click(screen.getByRole("tab", { name: "JSON" }));

    const manifest = screen.getByTestId("composer-manifest");
    expect(manifest).toBeInTheDocument();
    expect(manifest).toHaveTextContent('"schema": "bizapp.v1"');
    expect(manifest).toHaveTextContent('"kind": "iot-room-monitor"');
    expect(screen.queryByTestId("composer-node-external")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Sao chép manifest/ }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Visual Canvas" }));

    expect(screen.getByTestId("composer-node-external")).toBeInTheDocument();
    expect(screen.queryByTestId("composer-manifest")).not.toBeInTheDocument();
  });

  it("renders English copy aligned with the Vietnamese source", () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <LandingPage />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText("One core.")).toBeInTheDocument();
    expect(screen.getByText("Nine apps, ready to install.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "An IoT app that monitors server-room temperature — no separate backend.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Server-room temperature monitor")).toBeInTheDocument();
    expect(screen.getByText("Average temperature by device")).toBeInTheDocument();
    expect(screen.queryByText("Giám sát nhiệt độ phòng máy")).not.toBeInTheDocument();
  });

  it("expands one FAQ at a time and keeps the rest inert", () => {
    render(
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <LandingPage />
      </NextIntlClientProvider>,
    );

    const first = screen.getByRole("button", { name: /OpenVie là gì\?/i });
    const second = screen.getByRole("button", {
      name: /Tôi có thể tự triển khai không\?/i,
    });

    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(second).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(second);

    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(first).toHaveAttribute("aria-expanded", "false");

    const firstAnswer = document.getElementById(
      first.getAttribute("aria-controls") ?? "",
    );
    const secondAnswer = document.getElementById(
      second.getAttribute("aria-controls") ?? "",
    );
    expect(firstAnswer).toHaveAttribute("aria-hidden", "true");
    expect(secondAnswer).toHaveAttribute("aria-hidden", "false");
    expect(firstAnswer).toHaveAttribute("inert");
    expect(secondAnswer).not.toHaveAttribute("inert");
  });
});
