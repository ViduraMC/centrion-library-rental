const REQUEST_TIMEOUT_MS = 15_000;
const API_URL = import.meta.env.VITE_API_URL;

/** Sent on window when the server no longer accepts the login cookie. */
export const SESSION_ENDED_EVENT = 'session-ended';

export interface FieldError {
  field: string;
  message: string;
}

interface ErrorBody {
  error?: { code: string; message: string; details?: unknown };
}

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const isFieldErrors = (details: unknown): details is FieldError[] =>
  Array.isArray(details) &&
  details.every((detail) => typeof detail === 'object' && detail !== null && 'field' in detail);

/** Turns any thrown value into text for the user. */
export const getErrorMessage = (error: unknown): string => {
  if (!(error instanceof Error)) return 'Something went wrong. Please try again';
  if (error instanceof ApiError && isFieldErrors(error.details)) {
    const fields = error.details.map(({ field, message }) => `${field} ${message}`);
    return `${error.message}: ${fields.join(', ')}`;
  }
  return error.message;
};

/** Calls the API and returns the parsed body. The login cookie is sent by the browser. */
export const request = async <Body>(
  path: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {},
): Promise<Body> => {
  const isFormData = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      // The browser sets the content type of a form itself, with the boundary it needs.
      ...(isFormData && { body }),
      ...(body !== undefined &&
        !isFormData && {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'The server could not be reached. Please try again');
  }

  // Logout has no body, and a proxy error page is not JSON.
  const payload: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const { error } = (payload ?? {}) as ErrorBody;
    if (error?.code === 'UNAUTHENTICATED') window.dispatchEvent(new Event(SESSION_ENDED_EVENT));
    throw new ApiError(
      error?.code ?? 'UNKNOWN_ERROR',
      error?.message ?? 'Something went wrong. Please try again',
      error?.details,
    );
  }
  return payload as Body;
};
