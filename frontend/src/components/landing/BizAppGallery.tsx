"use client"

import type { CSSProperties } from "react"
import { useLocale, useTranslations } from "next-intl"
import { ArrowDown, Plus } from "lucide-react"

import { BIZ_APPS } from "./bizapps-data"

export function BizAppGallery() {
  const t = useTranslations("Landing.bizapps")
  const locale = useLocale() === "en" ? "en" : "vi"

  return (
    <div className="ov-bizapps">
      <div className="ov-bizapps-heading ov-reveal">
        <p className="ov-landing-kicker">{t("eyebrow")}</p>
        <h2 className="ov-landing-h2">{t("title")}</h2>
        <p className="ov-bizapps-lede">{t("description")}</p>
      </div>

      <div className="ov-bizapps-grid">
        {BIZ_APPS.map((app) => {
          const Icon = app.icon
          return (
            <article
              key={app.kind}
              className="ov-bizapp-card ov-reveal"
              data-testid="bizapp-card"
              style={{ "--app-color": app.color } as CSSProperties}
            >
              <span className="ov-bizapp-icon" aria-hidden="true">
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <h3 className="ov-bizapp-name">{app.name[locale]}</h3>
                <p className="ov-bizapp-desc">{app.description[locale]}</p>
              </div>
            </article>
          )
        })}
      </div>

      <div className="ov-bizapps-foot ov-reveal">
        <p className="ov-bizapps-custom">
          <Plus className="size-4" aria-hidden="true" />
          <span>{t("custom")}</span>
        </p>
        <p className="ov-bizapps-scroll">
          <span>{t("scroll")}</span>
          <ArrowDown className="size-4" aria-hidden="true" />
        </p>
      </div>
    </div>
  )
}
