"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ApiClientError,
  fetchCurrentUser,
  logoutRequest,
  refreshSessionRequest,
} from "@/client/lib/api";
import type { PublicUser } from "@/types";

export interface UseAuthResult {
  user: PublicUser | null;
  loading: boolean;
  error: string | null;
  reloadUser: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  logout: () => Promise<void>;
}

export function useAuth(): UseAuthResult {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reloadUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCurrentUser();
      setUser(data.user);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setUser(null);
      } else {
        setError(err instanceof Error ? err.message : "Failed to load session");
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    setError(null);
    try {
      const data = await refreshSessionRequest();
      setUser(data.user);
      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to refresh session",
      );
      setUser(null);
      return false;
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      await logoutRequest();
    } finally {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 401) {
          setUser(null);
        } else {
          setError(
            err instanceof Error ? err.message : "Failed to load session",
          );
          setUser(null);
        }
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    user,
    loading,
    error,
    reloadUser,
    refreshSession,
    logout,
  };
}
