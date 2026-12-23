import type {
  ApiErrorResponse,
  AuthResponse,
  HealthResponse,
  LiveMatchesResponse,
  LoginRequest,
  MatchBallsResponse,
  PublicUser,
  SignupRequest,
} from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => null)) as
    | T
    | ApiErrorResponse
    | null;

  if (!response.ok) {
    const err = data as ApiErrorResponse | null;
    throw new ApiClientError(
      err?.error ?? `Request failed with status ${response.status}`,
      response.status,
      err?.code,
    );
  }

  return data as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/health`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  return parseJsonOrThrow<HealthResponse>(response);
}

export async function signupRequest(
  payload: SignupRequest,
): Promise<{ user: PublicUser }> {
  const response = await fetch(`${API_BASE_URL}/auth/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<{ user: PublicUser }>(response);
}

export async function loginRequest(
  payload: LoginRequest,
): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AuthResponse>(response);
}

export async function refreshSessionRequest(): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { Accept: "application/json" },
    credentials: "include",
  });
  return parseJsonOrThrow<AuthResponse>(response);
}

export async function logoutRequest(): Promise<{ success: true }> {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    headers: { Accept: "application/json" },
    credentials: "include",
  });
  return parseJsonOrThrow<{ success: true }>(response);
}

export async function fetchCurrentUser(): Promise<{ user: PublicUser }> {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
  });
  return parseJsonOrThrow<{ user: PublicUser }>(response);
}

export async function fetchLiveMatches(): Promise<LiveMatchesResponse> {
  const response = await fetch(`${API_BASE_URL}/matches`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  return parseJsonOrThrow<LiveMatchesResponse>(response);
}

export async function fetchMatchBallsSince(
  matchId: string,
  since = 0,
): Promise<MatchBallsResponse> {
  const response = await fetch(
    `${API_BASE_URL}/matches/${encodeURIComponent(matchId)}/balls?since=${since}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    },
  );
  return parseJsonOrThrow<MatchBallsResponse>(response);
}
