"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  LogOutIcon,
  RefreshIcon,
  ShieldIcon,
  UserIcon,
} from "@/client/components/Icons";
import { useAuth } from "@/client/hooks/useAuth";

export function DashboardView() {
  const { user, loading, error, refreshSession, logout } = useAuth();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<"refresh" | "logout" | null>(
    null,
  );

  async function handleRefresh() {
    setStatusMessage(null);
    setBusyAction("refresh");
    try {
      const ok = await refreshSession();
      if (ok) {
        setStatusMessage("Session refreshed.");
      }
    } finally {
      setBusyAction(null);
    }
  }

  async function handleLogout() {
    setStatusMessage(null);
    setBusyAction("logout");
    try {
      await logout();
      setStatusMessage("You have been signed out.");
    } finally {
      setBusyAction(null);
    }
  }

  if (loading) {
    return (
      <div className="card p-6 text-center" role="status" aria-live="polite">
        <div className="icon-tile mx-auto mb-3">
          <RefreshIcon />
        </div>
        <p className="text-sm font-medium text-[var(--flat-muted)]">
          Loading...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="card p-5 sm:p-6 space-y-5">
        {statusMessage && (
          <div className="flat-alert flat-alert-success" role="status">
            <CheckCircleIcon className="shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}

        {error && (
          <div className="flat-alert flat-alert-error" role="alert">
            <AlertCircleIcon className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <Link href="/matches" className="button button-orange w-full">
            <span>Live Matches</span>
            <ArrowRightIcon />
          </Link>
          <Link href="/login" className="button w-full">
            <span>Sign In</span>
            <ArrowRightIcon />
          </Link>
          <Link href="/signup" className="button button-green w-full">
            <span>Create Account</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`icon-tile ${
              user.role === "admin" ? "icon-tile-purple" : ""
            }`}
          >
            <UserIcon width={22} height={22} />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold leading-tight truncate">
              {user.name}
            </h2>
            <p className="text-sm text-[var(--flat-muted)] truncate">
              {user.email}
            </p>
          </div>
        </div>

        <span
          className={`flat-badge shrink-0 ${
            user.role === "admin" ? "flat-badge-admin" : "flat-badge-fan"
          }`}
        >
          <ShieldIcon width={12} height={12} />
          {user.role}
        </span>
      </div>

      {statusMessage && (
        <div className="flat-alert flat-alert-success" role="status">
          <CheckCircleIcon className="shrink-0 mt-0.5" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div className="flat-alert flat-alert-error" role="alert">
          <AlertCircleIcon className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-col gap-3 pt-1">
        <button
          type="button"
          onClick={handleRefresh}
          disabled={busyAction !== null}
          className="button button-secondary w-full"
        >
          <RefreshIcon />
          <span>
            {busyAction === "refresh" ? "Refreshing..." : "Refresh Session"}
          </span>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          disabled={busyAction !== null}
          className="button button-orange w-full"
        >
          <LogOutIcon />
          <span>{busyAction === "logout" ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );
}
