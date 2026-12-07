"use client"

import { useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import {
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Database,
  GitBranch,
  Radio,
  ShieldCheck,
  Sparkles,
  Webhook,
  Workflow,
} from "lucide-react"

import { Link } from "@/i18n/navigation"
import { IOT_ROOM_MONITOR_MANIFEST } from "./iot-room-monitor-manifest"

const IOT_MANIFEST_JSON = JSON.stringify(IOT_ROOM_MONITOR_MANIFEST, null, 2)

const REPORT_LABEL = {
  vi: "nhiệt độ trung bình theo thiết bị",
  en: "Average temperature by device",
}

const PALETTE_BLOCKS = [
  { label: "Approval", icon: ShieldCheck },
  { label: "Assistant", icon: Bot },
  { label: "Knowledge base", icon: BookOpen },
  { label: "Report", icon: BarChart3 },
  { label: "Notifications", icon: Bell },
  { label: "Webhook", icon: Webhook },
  { label: "External API", icon: GitBranch },
]

const DEVICE_FIELDS = [
  ["code", "string"],
  ["name", "string"],
  ["location", "string"],
  ["enabled", "boolean"],
]

const READING_FIELDS = [
  ["device_code", "string"],
  ["temperature", "number"],
  ["humidity", "number"],
  ["reported_at", "date"],
]

function FieldList({ fields }: { fields: string[][] }) {
  return (
    <div className="ov-composer-fields">
      <p>4 fields:</p>
      <dl>
        {fields.map(([name, type]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{type}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function EntityNode({
  title,
  id,
  fields,
  testId,
}: {
  title: string
  id: string
  fields: string[][]
  testId: string
}) {
  return (
    <article className="ov-composer-node ov-composer-node--entity" data-testid={testId}>
      <div className="ov-composer-node-head">
        <span className="ov-composer-node-icon" aria-hidden="true">
          <Database className="size-3.5" />
        </span>
        <div className="min-w-0">
          <strong>{title}</strong>
          <span>{id}</span>
        </div>
      </div>
      <FieldList fields={fields} />
    </article>
  )
}

export function ComposerShowcase() {
  const t = useTranslations("Landing.bizapps.composer")
  const locale = useLocale() === "en" ? "en" : "vi"
  const [view, setView] = useState<"canvas" | "json">("canvas")
  const [copied, setCopied] = useState(false)

  async function copyManifest() {
    try {
      await navigator.clipboard.writeText(IOT_MANIFEST_JSON)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard access can be blocked; the manifest stays selectable.
    }
  }

  return (
    <div className="ov-composer">
      <div className="ov-composer-heading ov-reveal">
        <p className="ov-landing-kicker">{t("eyebrow")}</p>
        <h2 className="ov-landing-h2">{t("title")}</h2>
        <p className="ov-bizapps-lede">{t("description")}</p>
      </div>

      <div className="ov-composer-window ov-reveal" data-testid="composer-window">
        <div className="ov-composer-topbar">
          <div className="ov-composer-app">
            <span className="ov-composer-app-icon" aria-hidden="true">
              <Radio className="size-4" />
            </span>
            <div className="min-w-0">
              <strong>{IOT_ROOM_MONITOR_MANIFEST.name[locale]}</strong>
              <span>bizapp.v1 · iot-room-monitor · v1 · Custom</span>
            </div>
          </div>
          <div className="ov-composer-tabs" role="tablist" aria-label="Composer views">
            <button
              type="button"
              role="tab"
              aria-selected={view === "canvas"}
              data-active={view === "canvas" ? "" : undefined}
              onClick={() => setView("canvas")}
            >
              Visual Canvas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "json"}
              data-active={view === "json" ? "" : undefined}
              onClick={() => setView("json")}
            >
              JSON
            </button>
          </div>
          <div className="ov-composer-actions" aria-hidden="true">
            <span>Auto Layout</span>
            <span>Save Draft</span>
            <span className="primary">Install App</span>
          </div>
        </div>

        {view === "canvas" ? (
        <div className="ov-composer-body">
          <aside className="ov-composer-palette" aria-hidden="true">
            <p className="ov-composer-palette-label">ADD ENTITY</p>
            <div className="ov-composer-palette-item">
              <Sparkles className="size-3.5" />
              <span>Add Entity</span>
            </div>
            <p className="ov-composer-palette-label">ADD BLOCK</p>
            {PALETTE_BLOCKS.map(({ label, icon: Icon }) => (
              <div key={label} className="ov-composer-palette-item">
                <Icon className="size-3.5" />
                <span>{label}</span>
              </div>
            ))}
          </aside>

          <div className="ov-composer-canvas">
            <div className="ov-composer-canvas-grid" aria-hidden="true" />
            <div className="ov-composer-row">
              <article
                className="ov-composer-node ov-composer-node--block ov-composer-node--selected"
                data-testid="composer-node-external"
              >
                <div className="ov-composer-node-head">
                  <span className="ov-composer-node-icon" aria-hidden="true">
                    <Workflow className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <strong>External API</strong>
                    <span>mqttBlockId</span>
                  </div>
                  <span className="ov-composer-node-type">EXTERNAL_CALL</span>
                </div>
                <p className="ov-composer-node-body">MQTT topic configured</p>
              </article>

              <div className="ov-composer-edge ov-composer-edge--dashed" aria-hidden="true">
                <span>every PT1M</span>
              </div>

              <EntityNode title="Devices" id="devices" fields={DEVICE_FIELDS} testId="composer-node-devices" />
            </div>

            <div className="ov-composer-row">
              <article
                className="ov-composer-node ov-composer-node--block"
                data-testid="composer-node-report"
              >
                <div className="ov-composer-node-head">
                  <span className="ov-composer-node-icon" aria-hidden="true">
                    <BarChart3 className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <strong>Report</strong>
                    <span>report2</span>
                  </div>
                  <span className="ov-composer-node-type">REPORT</span>
                </div>
                <p className="ov-composer-node-body">1 report</p>
              </article>

              <div className="ov-composer-edge ov-composer-edge--curve" aria-hidden="true">
                <span>{REPORT_LABEL[locale]}</span>
              </div>

              <EntityNode
                title="Sensor Readings"
                id="readings"
                fields={READING_FIELDS}
                testId="composer-node-readings"
              />
            </div>
          </div>

          <aside className="ov-composer-inspector">
            <p className="ov-composer-inspector-eyebrow">External API</p>
            <p className="ov-composer-inspector-id">mqttBlockId</p>
            <dl>
              <div>
                <dt>Connector</dt>
                <dd>MQTT</dd>
              </div>
              <div>
                <dt>Topic</dt>
                <dd className="mono">openvie/facility/+/telemetry</dd>
              </div>
              <div>
                <dt>Schedule</dt>
                <dd>every PT1M</dd>
              </div>
              <div>
                <dt>Credential</dt>
                <dd>facility-mqtt</dd>
              </div>
            </dl>
          </aside>
        </div>
        ) : (
          <div className="ov-composer-json" data-testid="composer-manifest">
            <div className="ov-composer-json-bar">
              <span>bizapp.v1 · iot-room-monitor</span>
              <button type="button" className="ov-composer-copy" onClick={copyManifest}>
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? t("copied") : t("copy")}
              </button>
            </div>
            <pre>{IOT_MANIFEST_JSON}</pre>
          </div>
        )}

        <div className="ov-composer-status">
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          <span>Manifest is valid</span>
        </div>
      </div>

      <div className="ov-composer-cta ov-reveal">
        <Link href="/admin/apps/compose" className="ov-landing-btn-primary">
          {t("cta")}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <p>{t("note")}</p>
      </div>
    </div>
  )
}
