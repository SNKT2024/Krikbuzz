export interface HealthResponse {
  status: "ok";
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
}
