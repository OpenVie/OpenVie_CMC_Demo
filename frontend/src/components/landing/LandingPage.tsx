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

"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  ArrowDown,
  ArrowRight,
  Blocks,
  Building2,
  CheckCircle2,
  Lock,
  Moon,
  Plus,
  SearchCheck,
  ShieldCheck,
  Sun,
  Users,
  Workflow,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { LandingBackdrop } from "@/components/landing/LandingBackdrop";
import { BizAppGallery } from "@/components/landing/BizAppGallery";
import { ComposerShowcase } from "@/components/landing/ComposerShowcase";
import { transitionTheme } from "@/lib/theme-transition";

type Theme = "light" | "dark";
const LANDING_THEME_EVENT = "openvie:landing-themechange";
const DECK_STEPS = 9;
const REPO_URL = "https://github.com/OpenVie/OpenVie";

function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  return window.localStorage.getItem("openvie.theme") === "light" ? "light" : "dark";
}

function subscribeToThemeChange(onStoreChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === "openvie.theme") onStoreChange();
  };
  window.addEventListener(LANDING_THEME_EVENT, onStoreChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(LANDING_THEME_EVENT, onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

function serverThemeSnapshot(): Theme {
  return "dark";
}

function handleFaqPointerMove(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--faq-x", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--faq-y", `${event.clientY - rect.top}px`);
}

function handleFaqPointerLeave(event: ReactPointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--faq-x");
  event.currentTarget.style.removeProperty("--faq-y");
}

function GithubMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

export function LandingPage() {
  const t = useTranslations("Landing");
  const router = useRouter();
  const theme = useSyncExternalStore(subscribeToThemeChange, readStoredTheme, serverThemeSnapshot);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    document.documentElement.dataset.ovTheme = theme;
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggleTheme() {
    const nextTheme: Theme = theme === "light" ? "dark" : "light";
    transitionTheme(() => {
      window.localStorage.setItem("openvie.theme", nextTheme);
      window.dispatchEvent(new Event(LANDING_THEME_EVENT));
    });
    window.dispatchEvent(new Event("openvie:themechange"));
  }

  const deckRef = useRef<HTMLDivElement>(null);
  const deckActiveRef = useRef(false);
  const loginRedirectRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const atBottom = () =>
      window.innerHeight + window.scrollY >=
      Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - 4;
    const goToLogin = () => {
      if (loginRedirectRef.current || !atBottom()) return;
      loginRedirectRef.current = true;
      router.push("/login");
    };
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY > 0) goToLogin();
    };
    let touchStartY = 0;
    const onTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (event: TouchEvent) => {
      const currentY = event.touches[0]?.clientY ?? touchStartY;
      if (touchStartY - currentY > 24) goToLogin();
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [router]);

  useEffect(() => {
    const deck = deckRef.current;
    if (!deck) return;
    // jsdom (unit tests) and non-browser runtimes have no matchMedia.
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia(
      "(min-width: 1100px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)",
    );
    const panels = () =>
      Array.from(deck.querySelectorAll<HTMLElement>("[data-deck-panel]"));
    const inners = () =>
      Array.from(deck.querySelectorAll<HTMLElement>(".ov-landing-panel-inner"));
    let frame = 0;
    let current = -1;
    let fitted = false;
    let disposed = false;

    const stageHeight = () => Math.max(1, window.innerHeight - 64);
    const scrollRange = () =>
      Math.max(1, deck.offsetHeight - stageHeight() - 64);
    const deckTop = () => deck.getBoundingClientRect().top + window.scrollY;

    const resetScale = () => {
      for (const inner of inners()) inner.style.removeProperty("--panel-scale");
    };

    const fitPanels = () => {
      const available = Math.max(320, stageHeight() - 40 - 6);
      for (const inner of inners()) {
        inner.style.removeProperty("--panel-scale");
        const needed = inner.offsetHeight;
        if (needed > available) {
          const scale = Math.max(0.62, available / needed);
          inner.style.setProperty("--panel-scale", scale.toFixed(3));
        }
      }
    };

    const apply = () => {
      if (!media.matches) {
        deck.classList.remove("deck-ready");
        deckActiveRef.current = false;
        resetScale();
        fitted = false;
        for (const panel of panels()) {
          panel.removeAttribute("data-state");
          panel.removeAttribute("inert");
        }
        current = -1;
        return;
      }

      deck.classList.add("deck-ready");
      deckActiveRef.current = true;
      if (!fitted) {
        fitPanels();
        fitted = true;
      }
      const progress = Math.min(
        1,
        Math.max(0, (window.scrollY - deckTop()) / scrollRange()),
      );
      const index = Math.min(
        panels().length - 1,
        Math.floor(progress * (panels().length - 1) + 0.96),
      );
      if (index === current) return;
      current = index;
      panels().forEach((panel, panelIndex) => {
        if (panelIndex === index) {
          panel.dataset.state = "active";
          panel.removeAttribute("inert");
        } else {
          panel.dataset.state = panelIndex < index ? "before" : "after";
          panel.setAttribute("inert", "");
        }
      });
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        apply();
      });
    };
    const onResize = () => {
      fitted = false;
      apply();
    };

    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    media.addEventListener("change", onResize);
    if (document.fonts) {
      void document.fonts.ready.then(() => {
        if (disposed) return;
        fitted = false;
        apply();
      });
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      media.removeEventListener("change", onResize);
      deck.classList.remove("deck-ready");
      resetScale();
      for (const panel of panels()) {
        panel.removeAttribute("data-state");
        panel.removeAttribute("inert");
      }
    };
  }, []);

  const goToStep =
    (index: number) => (event: ReactMouseEvent<HTMLAnchorElement>) => {
      const deck = deckRef.current;
      if (!deck || !deckActiveRef.current) return;
      event.preventDefault();
      const stageHeight = Math.max(1, window.innerHeight - 64);
      const totalRange = Math.max(1, deck.offsetHeight - stageHeight - 64);
      const top = deck.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: top + (totalRange * index) / (DECK_STEPS - 1),
        behavior: "smooth",
      });
    };

  const whyItems = [
    {
      icon: Blocks,
      title: t("why.items.core.title"),
      description: t("why.items.core.description"),
    },
    {
      icon: Workflow,
      title: t("why.items.responsibility.title"),
      description: t("why.items.responsibility.description"),
    },
    {
      icon: SearchCheck,
      title: t("why.items.ai.title"),
      description: t("why.items.ai.description"),
    },
    {
      icon: ShieldCheck,
      title: t("why.items.lockIn.title"),
      description: t("why.items.lockIn.description"),
    },
  ];

  const processItems = [
    {
      step: "01",
      icon: Building2,
      title: t("process.items.start.title"),
      description: t("process.items.start.description"),
    },
    {
      step: "02",
      icon: Blocks,
      title: t("process.items.declare.title"),
      description: t("process.items.declare.description"),
    },
    {
      step: "03",
      icon: Workflow,
      title: t("process.items.approve.title"),
      description: t("process.items.approve.description"),
    },
    {
      step: "04",
      icon: SearchCheck,
      title: t("process.items.ask.title"),
      description: t("process.items.ask.description"),
    },
  ];

  const roleItems = [
    {
      icon: ShieldCheck,
      code: "ORG_OWNER",
      title: t("roles.items.owner.title"),
      description: t("roles.items.owner.description"),
      points: [
        t("roles.items.owner.point1"),
        t("roles.items.owner.point2"),
      ],
    },
    {
      icon: Building2,
      code: "WORKSPACE_ADMIN",
      title: t("roles.items.admin.title"),
      description: t("roles.items.admin.description"),
      points: [
        t("roles.items.admin.point1"),
        t("roles.items.admin.point2"),
      ],
    },
    {
      icon: Users,
      code: "MEMBER",
      title: t("roles.items.member.title"),
      description: t("roles.items.member.description"),
      points: [
        t("roles.items.member.point1"),
        t("roles.items.member.point2"),
      ],
    },
  ];

  const faqItems = [
    { question: t("faq.items.one.question"), answer: t("faq.items.one.answer") },
    { question: t("faq.items.two.question"), answer: t("faq.items.two.answer") },
    { question: t("faq.items.four.question"), answer: t("faq.items.four.answer") },
    { question: t("faq.items.five.question"), answer: t("faq.items.five.answer") },
    { question: t("faq.items.six.question"), answer: t("faq.items.six.answer") },
  ];

  return (
    <div className="ov-landing">
      <LandingBackdrop theme={theme} />

      {/* Sticky Header */}
      <header className="ov-landing-header">
        <div className="ov-landing-container flex h-16 items-center justify-between gap-3">
          <div className="ov-landing-brand-group">
            <Link href="/" className="ov-landing-brand shrink-0">
              <span className="ov-landing-brand-mark" aria-hidden="true" />
              <span className="ov-landing-brand-name">OpenVie</span>
            </Link>
            <span className="ov-landing-brand-divider" aria-hidden="true" />
            <a
              href="https://cmcu.edu.vn/en/cmcuniversity/"
              target="_blank"
              rel="noreferrer"
              className="shrink-0"
            >
              <Image
                src="/brand/cmc-university.png"
                alt="CMC University"
                width={1200}
                height={219}
                className="ov-landing-partner-logo"
              />
            </a>
          </div>

          <nav aria-label="Landing" className="hidden lg:flex items-center gap-6">
            <a href="#why" className="ov-landing-nav-link" onClick={goToStep(3)}>
              {t("nav.why")}
            </a>
            <a href="#process" className="ov-landing-nav-link" onClick={goToStep(4)}>
              {t("nav.process")}
            </a>
            <a href="#roles" className="ov-landing-nav-link" onClick={goToStep(5)}>
              {t("nav.roles")}
            </a>
            <a href="#open-source" className="ov-landing-nav-link" onClick={goToStep(6)}>
              {t("nav.openSource")}
            </a>
            <Link href="/documentation" className="ov-landing-nav-link">
              {t("nav.docs")}
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="ov-landing-control"
              onClick={toggleTheme}
              aria-label={theme === "light" ? t("nav.switchDark") : t("nav.switchLight")}
            >
              {theme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </button>
            <LanguageSwitcher className="ov-landing-control ov-landing-lang" variant="dark" />
            <span className="hidden xl:contents">
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="ov-landing-btn-ghost"
              >
                <GithubMark className="size-4" />
                {t("nav.selfHost")}
              </a>
            </span>
            <span className="hidden sm:contents xl:hidden">
              <Link href="/login" className="ov-landing-btn-ghost">
                {t("cta.signIn")}
              </Link>
            </span>
            <Link href="/register-org" className="ov-landing-btn-primary">
              <span>{t("cta.createOrgShort")}</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
        <span className="ov-landing-progress" aria-hidden="true" />
      </header>

      <main className="relative z-10">
        <div
          className="ov-landing-deck deck-ready"
          ref={deckRef}
          style={{ "--deck-steps": DECK_STEPS } as CSSProperties}
        >
          <div className="ov-landing-stage">
        {/* Hero */}
        <section data-deck-panel className="ov-landing-panel ov-landing-container ov-landing-hero pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="ov-landing-panel-inner ov-landing-hero-content grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5 min-w-0 space-y-6">
              <div className="ov-landing-eyebrow">
                <span className="ov-landing-eyebrow-dot" aria-hidden="true" />
                {t("hero.eyebrow")}
              </div>

              <h1 className="ov-landing-h1">
                {t("hero.titleStart")}{" "}
                <span className="ov-landing-accent">{t("hero.titleHighlight")}</span>
              </h1>

              <p className="ov-landing-lead max-w-2xl">
                {t("hero.description")}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/register-org" className="ov-landing-btn-primary ov-landing-btn-lg">
                  <span>{t("cta.createOrg")}</span>
                  <ArrowRight className="size-4" />
                </Link>
                <Link href="/login" className="ov-landing-btn-outline ov-landing-btn-lg">
                  {t("cta.signIn")}
                </Link>
              </div>

              <div className="ov-landing-trust flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium ov-landing-muted">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-4 ov-landing-accent" />
                  {t("hero.trust.apache")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="size-4 ov-landing-accent" />
                  {t("hero.trust.isolated")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="size-4 ov-landing-accent" />
                  {t("hero.trust.instant")}
                </span>
              </div>
            </div>

            {/* Product demo video */}
            <div className="lg:col-span-7 min-w-0">
              <div className="ov-landing-video">
                <div className="ov-landing-video-glow" aria-hidden="true" />
                <div className="ov-landing-video-panel">
                  <div className="ov-landing-video-chrome" aria-hidden="true">
                    <span className="ov-landing-video-dot" data-tone="red" />
                    <span className="ov-landing-video-dot" data-tone="yellow" />
                    <span className="ov-landing-video-dot" data-tone="green" />
                    <span className="ov-landing-video-address" />
                  </div>
                  <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    aria-label="Video demo OpenVie"
                    className="ov-landing-video-media"
                  >
                    <source src="/headless-demo.mp4" type="video/mp4" />
                  </video>
                </div>
              </div>
            </div>
          </div>

          <a href="#bizapps" className="ov-landing-scroll-cue" onClick={goToStep(1)}>
            <span>{t("hero.scrollCue")}</span>
            <ArrowDown className="size-4" aria-hidden="true" />
          </a>
        </section>

        {/* App library */}
        <section id="bizapps" data-deck-panel className="ov-landing-panel ov-landing-container ov-landing-section">
          <div className="ov-landing-panel-inner">
            <BizAppGallery />
          </div>
        </section>

        {/* Composer showcase */}
        <section id="composer" data-deck-panel className="ov-landing-panel ov-landing-container ov-landing-section">
          <div className="ov-landing-panel-inner">
            <ComposerShowcase />
          </div>
        </section>

        {/* Why OpenVie */}
        <section data-deck-panel id="why" className="ov-landing-panel ov-landing-container ov-landing-section">
          <div className="ov-landing-panel-inner">
          <div className="max-w-2xl space-y-2.5 ov-reveal">
            <p className="ov-landing-kicker">{t("why.eyebrow")}</p>
            <h2 className="ov-landing-h2">{t("why.title")}</h2>
            <p className="text-sm leading-relaxed sm:text-base ov-landing-muted">
              {t("why.description")}
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {whyItems.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="ov-landing-card ov-reveal space-y-3">
                  <span className="ov-landing-icon-box">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="text-lg font-extrabold tracking-tight">{item.title}</h3>
                  <p className="text-sm leading-relaxed ov-landing-muted">{item.description}</p>
                </article>
              );
            })}
          </div>
          </div>
        </section>

        {/* Process */}
        <section data-deck-panel id="process" className="ov-landing-panel ov-landing-container ov-landing-section">
          <div className="ov-landing-panel-inner">
          <div className="max-w-2xl space-y-2.5 ov-reveal">
            <p className="ov-landing-kicker">{t("process.eyebrow")}</p>
            <h2 className="ov-landing-h2">{t("process.title")}</h2>
            <p className="text-sm leading-relaxed sm:text-base ov-landing-muted">
              {t("process.description")}
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {processItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="ov-landing-hpdi-item ov-reveal space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-2xl font-extrabold ov-landing-accent">
                      {item.step}
                    </span>
                    <Icon className="size-4 ov-landing-muted" />
                  </div>
                  <h3 className="text-base font-bold">{item.title}</h3>
                  <p className="text-sm leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-6 text-xs leading-relaxed ov-landing-muted">
            {t("process.note")}
          </p>
          </div>
        </section>

        {/* Roles */}
        <section data-deck-panel id="roles" className="ov-landing-panel ov-landing-container ov-landing-section">
          <div className="ov-landing-panel-inner">
          <div className="max-w-2xl space-y-2.5 ov-reveal">
            <p className="ov-landing-kicker">{t("roles.eyebrow")}</p>
            <h2 className="ov-landing-h2">{t("roles.title")}</h2>
            <p className="text-sm leading-relaxed sm:text-base ov-landing-muted">
              {t("roles.description")}
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {roleItems.map((role) => {
              const Icon = role.icon;
              return (
                <article key={role.code} className="ov-landing-card ov-reveal space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="ov-landing-icon-box">
                      <Icon className="size-5" />
                    </span>
                    <div>
                      <p className="ov-landing-kicker text-[11px]">{role.code}</p>
                      <h3 className="text-lg font-extrabold tracking-tight">{role.title}</h3>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed ov-landing-muted">{role.description}</p>
                  <ul className="space-y-2 pt-1">
                    {role.points.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 ov-landing-accent" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
          <p className="ov-landing-note mt-6 text-xs leading-relaxed ov-landing-muted">
            {t("roles.aiNote")}
          </p>
          </div>
        </section>

        {/* Open source */}
        <section data-deck-panel id="open-source" className="ov-landing-panel ov-landing-container ov-landing-section">
          <div className="ov-landing-panel-inner">
          <div className="max-w-2xl space-y-2.5 ov-reveal">
            <p className="ov-landing-kicker">{t("openSource.eyebrow")}</p>
            <h2 className="ov-landing-h2">{t("openSource.title")}</h2>
            <p className="text-sm leading-relaxed sm:text-base ov-landing-muted">
              {t("openSource.description")}
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <article className="ov-landing-card ov-landing-open-card ov-reveal flex flex-col gap-3">
              <h3 className="text-lg font-extrabold tracking-tight">
                {t("openSource.architecture.title")}
              </h3>
              <div className="ov-landing-tier-stack">
                <div className="ov-landing-tier-bar ov-landing-tier-bar-3">
                  {t("openSource.architecture.tier3")}
                </div>
                <div className="ov-landing-tier-bar ov-landing-tier-bar-2">
                  {t("openSource.architecture.tier2")}
                </div>
                <div className="ov-landing-tier-bar ov-landing-tier-bar-1">
                  {t("openSource.architecture.tier1")}
                </div>
              </div>
              <p className="text-xs leading-relaxed ov-landing-muted">
                {t("openSource.architecture.note")}
              </p>
            </article>

            <article className="ov-landing-card ov-landing-open-card ov-reveal flex flex-col gap-3">
              <p className="ov-landing-kicker text-[11px]">
                {t("openSource.license.title")}
              </p>
              <p className="ov-landing-license-mark">{t("openSource.license.mark")}</p>
              <p className="text-sm leading-relaxed ov-landing-muted">
                {t("openSource.license.description")}
              </p>
            </article>

            <article className="ov-landing-card ov-landing-open-card ov-reveal flex flex-col gap-3">
              <h3 className="text-lg font-extrabold tracking-tight">
                {t("openSource.standards.title")}
              </h3>
              <div className="flex flex-wrap gap-2">
                {["SSO", "RBAC", "Audit", "Workflow"].map((tag) => (
                  <span key={tag} className="ov-landing-standard-badge">
                    {tag}
                  </span>
                ))}
              </div>
              <p className="text-sm leading-relaxed ov-landing-muted">
                {t("openSource.standards.description")}
              </p>
            </article>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="ov-landing-btn-primary"
            >
              <GithubMark className="size-4" />
              <span>{t("openSource.cta")}</span>
            </a>
            <p className="ov-landing-note text-xs leading-relaxed ov-landing-muted max-w-2xl">
              {t("openSource.note")}
            </p>
          </div>
          </div>
        </section>

        {/* FAQ */}
        <section data-deck-panel id="faq" className="ov-landing-panel ov-landing-container ov-landing-section">
          <div className="ov-landing-panel-inner">
          <div className="max-w-2xl space-y-2.5 ov-reveal">
            <p className="ov-landing-kicker">{t("faq.eyebrow")}</p>
            <h2 className="ov-landing-h2">{t("faq.title")}</h2>
            <p className="text-sm leading-relaxed sm:text-base ov-landing-muted">
              {t("faq.description")}
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 md:items-start">
            {faqItems.map((item, index) => {
              const open = openFaq === index
              const triggerId = `faq-trigger-${index}`
              const answerId = `faq-answer-${index}`

              return (
                <article
                  key={item.question}
                  className="ov-landing-card ov-reveal ov-faq-card"
                  data-open={open ? "true" : "false"}
                  onPointerMove={handleFaqPointerMove}
                  onPointerLeave={handleFaqPointerLeave}
                >
                  <h3 className="text-base font-bold">
                    <button
                      id={triggerId}
                      type="button"
                      className="ov-faq-trigger"
                      aria-expanded={open}
                      aria-controls={answerId}
                      onClick={() => setOpenFaq(open ? null : index)}
                    >
                      <span>{item.question}</span>
                      <span className="ov-faq-icon">
                        <Plus className="size-4" aria-hidden="true" />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={answerId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="ov-faq-answer"
                    data-open={open ? "true" : "false"}
                    aria-hidden={!open}
                    inert={!open}
                  >
                    <div>
                      <p className="text-sm leading-relaxed ov-landing-muted">{item.answer}</p>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section data-deck-panel className="ov-landing-panel ov-landing-container pt-6 pb-20">
          <div className="ov-landing-panel-inner">
          <div className="ov-landing-cta-banner ov-reveal">
            <div className="max-w-2xl space-y-3">
              <p className="ov-landing-kicker">{t("bottomCta.eyebrow")}</p>
              <h2 className="ov-landing-h2">{t("bottomCta.title")}</h2>
              <p className="text-sm leading-relaxed sm:text-base ov-landing-muted">
                {t("bottomCta.description")}
              </p>
              <p className="text-xs ov-landing-muted">{t("bottomCta.note")}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link href="/register-org" className="ov-landing-btn-primary ov-landing-btn-lg">
                <span>{t("cta.createOrg")}</span>
                <ArrowRight className="size-4" />
              </Link>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="ov-landing-btn-outline ov-landing-btn-lg"
              >
                <GithubMark className="size-4" />
                <span>{t("cta.viewSource")}</span>
              </a>
            </div>
          </div>
          </div>
        </section>
          </div>
        </div>
      </main>
    </div>
  );
}
