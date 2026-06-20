import type { AxiosError } from "axios";
import type { ApiErrorResponse } from "@api/types";

export function extractApiError(error: unknown): string {
  const axiosError = error as AxiosError<ApiErrorResponse>;
  return (
    axiosError.response?.data?.message ??
    (error instanceof Error ? error.message : "An unexpected error occurred")
  );
}

export function extractFieldErrors(error: unknown): Record<string, string> {
  const axiosError = error as AxiosError<ApiErrorResponse>;
  const errors = axiosError.response?.data?.errors ?? [];
  return errors.reduce<Record<string, string>>((acc, e) => {
    if (e.field) acc[e.field] = e.message;
    return acc;
  }, {});
}
