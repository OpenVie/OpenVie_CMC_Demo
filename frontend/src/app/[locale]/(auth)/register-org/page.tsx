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

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { AlertCircle, ArrowLeft, Building2, Eye, EyeOff, Loader2, X } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/components/providers/StoreProvider";
import { authApiErrorMessage, registerOrgApi } from "@/lib/auth-api";

type RegisterOrgForm = {
  organizationName: string;
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

/**
 * Self-service organization registration (Level 1 multi-org: 1 email = 1
 * isolated organization). Provisions the org, default General workspace,
 * knowledge base, chatbot, and ORG_OWNER session, then enters the app directly.
 */
export default function RegisterOrgPage() {
  const t = useTranslations("Auth");
  const to = useTranslations("RegisterOrg");
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const schema = z
    .object({
      organizationName: z.string().trim().min(1, to("validation.orgRequired")).max(255),
      fullName: z.string().trim().min(1, t("validation.enterFullName")).max(255),
      email: z.string().trim().min(1, t("validation.emailRequired")).email(t("validation.invalidEmail")),
      password: z
        .string()
        .min(12, t("validation.passwordLength"))
        .max(128, to("validation.passwordMaxLength"))
        .refine((val) => val !== "OpenVie@123", to("validation.devPasswordDisallowed")),
      confirmPassword: z.string(),
    })
    .refine((values) => values.password === values.confirmPassword, {
      path: ["confirmPassword"],
      message: t("validation.passwordsMismatch"),
    });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterOrgForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      organizationName: "",
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: RegisterOrgForm) => {
    setApiError(null);
    try {
      const res = await registerOrgApi({
        organizationName: data.organizationName,
        fullName: data.fullName,
        email: data.email,
        password: data.password,
      });
      setAuth(res.user, res.accessToken);
      router.replace("/");
    } catch (cause) {
      setApiError(authApiErrorMessage(cause, to("fallback")));
    }
  };

  return (
    <>
      <Link href="/" className="ov-auth-brand" aria-label="OpenVie">
        <div className="ov-auth-brand-mark">
          <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="3" />
            <circle cx="16" cy="16" r="5" fill="currentColor" />
          </svg>
        </div>
        <span>OpenVie</span>
      </Link>
      <p className="ov-auth-tagline">{to("tagline")}</p>

      <div className="ov-auth-card">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#1fb6ff]/30 bg-[#1fb6ff]/10 px-2.5 py-1 text-xs font-semibold text-[#1fb6ff]">
          <Building2 className="size-3.5" />
          <span>{to("badge")}</span>
        </div>
        <h1>{to("title")}</h1>
        <p className="ov-auth-subtitle">{to("description")}</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="organizationName" className="ov-auth-label">
              {to("organizationName")}
            </label>
            <input
              id="organizationName"
              autoComplete="organization"
              placeholder={to("organizationPlaceholder")}
              disabled={isSubmitting}
              aria-invalid={!!errors.organizationName}
              className="ov-auth-input"
              {...register("organizationName", { onChange: () => setApiError(null) })}
            />
            {errors.organizationName && (
              <p className="text-red-400 text-xs">{errors.organizationName.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fullName" className="ov-auth-label">
              {t("fullName")}
            </label>
            <input
              id="fullName"
              autoComplete="name"
              placeholder={to("fullNamePlaceholder")}
              disabled={isSubmitting}
              aria-invalid={!!errors.fullName}
              className="ov-auth-input"
              {...register("fullName", { onChange: () => setApiError(null) })}
            />
            {errors.fullName && (
              <p className="text-red-400 text-xs">{errors.fullName.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="ov-auth-label">
              {t("email")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="owner@company.com"
              disabled={isSubmitting}
              aria-invalid={!!errors.email}
              className="ov-auth-input"
              {...register("email", { onChange: () => setApiError(null) })}
            />
            {errors.email && (
              <p className="text-red-400 text-xs">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="ov-auth-label">
              {t("password")}
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••••••"
                disabled={isSubmitting}
                aria-invalid={!!errors.password}
                className="ov-auth-input pr-10"
                {...register("password", { onChange: () => setApiError(null) })}
              />
              <button
                type="button"
                tabIndex={-1}
                disabled={isSubmitting}
                onClick={() => setShowPassword((v) => !v)}
                className="ov-auth-eye"
                aria-label={showPassword ? t("hidePassword") : t("showPassword")}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs text-[#8e9992]">{to("passwordHint")}</p>
            {errors.password && (
              <p className="text-red-400 text-xs">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="confirmPassword" className="ov-auth-label">
              {t("confirmPassword")}
            </label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••••••"
              disabled={isSubmitting}
              aria-invalid={!!errors.confirmPassword}
              className="ov-auth-input"
              {...register("confirmPassword", { onChange: () => setApiError(null) })}
            />
            {errors.confirmPassword && (
              <p className="text-red-400 text-xs">{errors.confirmPassword.message}</p>
            )}
          </div>

          {apiError && (
            <div role="alert" className="ov-auth-error">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="flex-1">{apiError}</p>
              <button
                type="button"
                onClick={() => setApiError(null)}
                className="text-red-400 hover:text-red-200 p-0.5 rounded"
                aria-label={t("dismissError")}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className={cn("ov-auth-btn", isSubmitting && "opacity-70")}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {to("submitting")}
              </>
            ) : (
              to("submit")
            )}
          </button>
        </form>

        <div className="ov-auth-footer">
          <p>
            {to("haveAccount")}{" "}
            <Link href="/login" className="ov-auth-link">
              {t("login.signIn")}
            </Link>
          </p>
          <p>
            <Link href="/" className="inline-flex items-center gap-1 text-xs ov-auth-link">
              <ArrowLeft className="size-3.5" />
              {to("backHome")}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
