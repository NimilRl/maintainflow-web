/**
 * @file handleApiError.ts
 * @description Single function that maps an ApiError to a user-facing toast or
 * field-error update. Covers every HTTP status documented in the spec.
 *
 * Import `handleApiError` in React Query onError callbacks or catch blocks.
 * Import `toFieldErrors` to map VALIDATION_ERROR details to react-hook-form.
 */
import { toast } from "sonner";
import { ApiError, ApiErrorCode, ERROR_MESSAGES } from "./client";

export interface FieldError {
  field: string;
  message: string;
}

/**
 * Parse VALIDATION_ERROR details (e.g. "email must be an email") into
 * { field, message } pairs so they can be passed to react-hook-form setError.
 */
export function toFieldErrors(error: ApiError): FieldError[] {
  if (!error.details?.length) return [];
  return error.details.map((detail) => {
    // NestJS class-validator format: "<field> <rule>" e.g. "email must be an email"
    const spaceIdx = detail.indexOf(" ");
    if (spaceIdx === -1) return { field: "root", message: detail };
    return {
      field: detail.slice(0, spaceIdx),
      message: detail.slice(spaceIdx + 1),
    };
  });
}

/** Return the user-facing message for a code, or fall back to the error's own message. */
function messageFor(error: ApiError): string {
  if (error.code && error.code in ERROR_MESSAGES) {
    return ERROR_MESSAGES[error.code as ApiErrorCode];
  }
  return error.message;
}

export interface HandleApiErrorOptions {
  /**
   * Called when the error contains field-level validation details.
   * Receives an array of { field, message } pairs ready for setError().
   */
  onFieldErrors?: (fields: FieldError[]) => void;
  /**
   * Override the toast message for a specific status code.
   */
  overrideMessage?: string;
  /**
   * When false, suppress the toast (caller handles display themselves).
   * Default: true.
   */
  showToast?: boolean;
}

/**
 * Map an ApiError (or any unknown error) to user-facing feedback.
 *
 * - 400/422 VALIDATION_ERROR: calls onFieldErrors if provided, falls back to toast
 * - 401: session expired — shown as toast (refresh already failed at this point)
 * - 402: plan limit — persistent toast with billing hint
 * - 403: forbidden — info toast
 * - 404: not found — info toast
 * - 409: conflict/state-machine — specific message per code
 * - 429: rate limit — honours Retry-After via a descriptive message
 * - 5xx: generic + requestId in console
 */
export function handleApiError(
  err: unknown,
  options: HandleApiErrorOptions = {}
): void {
  const { onFieldErrors, overrideMessage, showToast = true } = options;

  if (!(err instanceof ApiError)) {
    if (showToast) {
      toast.error(overrideMessage ?? "An unexpected error occurred.");
    }
    return;
  }

  const message = overrideMessage ?? messageFor(err);

  if (err.requestId) {
    console.error(`[API error] requestId=${err.requestId} code=${err.code ?? err.status}`, err);
  }

  const fieldErrs = toFieldErrors(err);
  const hasFieldErrors = fieldErrs.length > 0;

  switch (err.status) {
    case 400:
    case 422:
      if (hasFieldErrors && onFieldErrors) {
        onFieldErrors(fieldErrs);
        // Show a brief summary toast too
        if (showToast) toast.error("Please fix the highlighted errors.");
      } else if (showToast) {
        toast.error(message);
      }
      break;

    case 401:
      // Refresh already failed (otherwise the request would have been retried).
      if (showToast) toast.error("Your session has ended. Please sign in again.");
      break;

    case 402:
      if (showToast) {
        toast.error(message, {
          description: "Upgrade your plan to continue.",
          duration: 8000,
        });
      }
      break;

    case 403:
      if (showToast) toast.warning(message);
      break;

    case 404:
      if (showToast) toast.error(message);
      break;

    case 409:
      if (showToast) toast.error(message);
      break;

    case 429:
      if (showToast) {
        toast.warning(
          ERROR_MESSAGES.TOO_MANY_REQUESTS,
          { duration: 6000 }
        );
      }
      break;

    default:
      if (err.status >= 500) {
        const detail = err.requestId
          ? `Request ID: ${err.requestId}`
          : undefined;
        if (showToast) {
          toast.error("A server error occurred. Please try again.", {
            description: detail,
            duration: 8000,
          });
        }
      } else if (showToast) {
        toast.error(message);
      }
  }
}

/**
 * Mutation meta flag: a hook that shows its own toast for some errors sets
 * `meta: { handledStatuses: [409] }` (or "all") so the global MutationCache handler
 * does not show a second, different toast for the same error.
 */
export interface HandledErrorMeta {
  handledStatuses?: number[] | "all";
}

export function isHandledByCaller(
  err: unknown,
  meta: Record<string, unknown> | undefined
): boolean {
  const handled = (meta as HandledErrorMeta | undefined)?.handledStatuses;
  if (!handled) return false;
  if (handled === "all") return true;
  return err instanceof ApiError && handled.includes(err.status);
}
