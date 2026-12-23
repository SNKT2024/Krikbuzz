"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
} from "@/client/components/Icons";
import { loginRequest } from "@/client/lib/api";
import { loginSchema } from "@/shared/validation/auth";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justRegistered = searchParams.get("registered") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "email" && !nextErrors.email) nextErrors.email = issue.message;
        if (key === "password" && !nextErrors.password)
          nextErrors.password = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await loginRequest(parsed.data);
      router.push("/");
      router.refresh();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Unable to sign in. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="icon-tile">
          <LockIcon width={22} height={22} />
        </div>
        <div>
          <h2 className="text-2xl font-bold leading-tight">Sign In</h2>
          <p className="text-sm text-[var(--flat-muted)]">
            Access your krikbuzz account
          </p>
        </div>
      </div>

      {justRegistered && (
        <div className="flat-alert flat-alert-success mb-5" role="status">
          <CheckCircleIcon className="shrink-0 mt-0.5" />
          <span>Account created! Sign in with your new credentials.</span>
        </div>
      )}

      {serverError && (
        <div className="flat-alert flat-alert-error mb-5" role="alert">
          <AlertCircleIcon className="shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="login-email" className="flat-label">
            <MailIcon />
            Email address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            className={`flat-input ${fieldErrors.email ? "flat-input-error" : ""}`}
          />
          {fieldErrors.email && (
            <p
              id="login-email-error"
              className="mt-1.5 text-sm font-medium text-[var(--flat-orange-dark)]"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="login-password" className="flat-label">
            <LockIcon />
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "login-password-error" : undefined
              }
              className={`flat-input pr-12 ${
                fieldErrors.password ? "flat-input-error" : ""
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="icon-btn absolute right-1.5 top-1/2 -translate-y-1/2"
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
          {fieldErrors.password && (
            <p
              id="login-password-error"
              className="mt-1.5 text-sm font-medium text-[var(--flat-orange-dark)]"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        <button type="submit" disabled={submitting} className="button w-full">
          <span>{submitting ? "Signing in..." : "Sign In"}</span>
          {!submitting && <ArrowRightIcon />}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-[var(--flat-border)] text-center text-sm text-[var(--flat-muted)]">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="flat-link">
          Create one now
        </Link>
      </div>
    </div>
  );
}
