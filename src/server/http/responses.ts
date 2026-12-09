import "server-only";
import { z } from "zod";
import type { ApiErrorBody, ApiErrorCode } from "@/shared/types";
import { ProviderError } from "../providers/flight-provider";

/** Builds the one error shape every endpoint returns. */
export function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>,
): Response {
  const body: ApiErrorBody = { error: { code, message, ...(fieldErrors && { fieldErrors }) } };
  return Response.json(body, { status });
}

export function validationErrorResponse(error: z.ZodError): Response {
  const { formErrors, fieldErrors } = z.flattenError(error);
  return errorResponse(
    400,
    "VALIDATION_ERROR",
    formErrors[0] ?? "Some fields need attention",
    fieldErrors as Record<string, string[]>,
  );
}

/**
 * Maps unexpected errors to a status code. Internal details are logged on
 * the server and never sent to the browser.
 */
export function unexpectedErrorResponse(error: unknown): Response {
  if (error instanceof ProviderError) {
    console.error("[provider]", error);
    return errorResponse(502, "PROVIDER_ERROR", "Flight data is unavailable right now. Please try again.");
  }
  console.error("[unexpected]", error);
  return errorResponse(500, "INTERNAL_ERROR", "Something went wrong on our side.");
}
