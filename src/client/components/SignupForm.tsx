"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
  UserIcon,
} from "@/client/components/Icons";
import { signupRequest } from "@/client/lib/api";
import { signupSchema } from "@/shared/validation/auth";

interface PasswordRule {
  label: string;
  met: boolean;
}

function getPasswordRules(password: string): PasswordRule[] {
  return [
    { label: "8–72 characters", met: password.length >= 8 && password.length <= 72 },
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "One lowercase letter", met: /[a-z]/.test(password) },
    { label: "One number", met: /[0-9]/.test(password) },
    { label: "One special character", met: /[^A-Za-z0-9]/.test(password) },
  ];
}

export function SignupForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const rules = getPasswordRules(password);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    setFieldErrors({});

    const parsed = signupSchema.safeParse({ name, email, password });
    if (!parsed.success) {
      const nextErrors: { name?: string; email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "name" && !nextErrors.name) nextErrors.name = issue.message;
        if (key === "email" && !nextErrors.email) nextErrors.email = issue.message;
        if (key === "password" && !nextErrors.password)
          nextErrors.password = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await signupRequest(parsed.data);
      router.push("/login?registered=1");
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : "Unable to create account. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="icon-tile icon-tile-green">
          <UserIcon width={22} height={22} />
        </div>
        <div>
          <h2 className="text-2xl font-bold leading-tight">Create Account</h2>
          <p className="text-sm text-[var(--flat-muted)]">
            Register as a krikbuzz <strong className="text-[var(--flat-text)]">fan</strong>
          </p>
        </div>
      </div>

      {serverError && (
        <div className="flat-alert flat-alert-error mb-5" role="alert">
          <AlertCircleIcon className="shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="signup-name" className="flat-label">
            <UserIcon />
            Full name
          </label>
          <input
            id="signup-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            placeholder="Virat Sharma"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "signup-name-error" : undefined}
            className={`flat-input ${fieldErrors.name ? "flat-input-error" : ""}`}
          />
          {fieldErrors.name && (
            <p
              id="signup-name-error"
              className="mt-1.5 text-sm font-medium text-[var(--flat-orange-dark)]"
            >
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-email" className="flat-label">
            <MailIcon />
            Email address
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
            className={`flat-input ${fieldErrors.email ? "flat-input-error" : ""}`}
          />
          {fieldErrors.email && (
            <p
              id="signup-email-error"
              className="mt-1.5 text-sm font-medium text-[var(--flat-orange-dark)]"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-password" className="flat-label">
            <LockIcon />
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby="signup-password-rules"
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
            <p className="mt-1.5 text-sm font-medium text-[var(--flat-orange-dark)]">
              {fieldErrors.password}
            </p>
          )}

          <ul
            id="signup-password-rules"
            className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs"
            aria-label="Password requirements"
          >
            {rules.map((rule) => (
              <li
                key={rule.label}
                className={`flex items-center gap-1.5 font-medium ${
                  rule.met ? "text-[var(--flat-green-dark)]" : "text-[var(--flat-muted)]"
                }`}
              >
                <CheckCircleIcon
                  width={14}
                  height={14}
                  className={rule.met ? "opacity-100" : "opacity-40"}
                />
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="button button-green w-full"
        >
          <span>{submitting ? "Creating account..." : "Create Account"}</span>
          {!submitting && <ArrowRightIcon />}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-[var(--flat-border)] text-center text-sm text-[var(--flat-muted)]">
        Already have an account?{" "}
        <Link href="/login" className="flat-link">
          Sign in instead
        </Link>
      </div>
    </div>
  );
}
