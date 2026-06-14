export type ProviderName = "Gemini" | "Spoonacular";

export class ProviderError extends Error {
  readonly provider: ProviderName;
  readonly statusCode: number;
  readonly publicMessage: string;
  readonly retryable: boolean;

  constructor({
    provider,
    message,
    publicMessage,
    statusCode,
    retryable = false,
    cause,
  }: {
    provider: ProviderName;
    message: string;
    publicMessage: string;
    statusCode: number;
    retryable?: boolean;
    cause?: unknown;
  }) {
    super(message, { cause });
    this.name = "ProviderError";
    this.provider = provider;
    this.statusCode = statusCode;
    this.publicMessage = publicMessage;
    this.retryable = retryable;
  }
}

export function missingProviderKey(
  provider: ProviderName,
  variableName: string,
) {
  return new ProviderError({
    provider,
    message: `${provider} is enabled but ${variableName} is not configured.`,
    publicMessage: `${provider} is not configured on the server.`,
    statusCode: 503,
  });
}

function readErrorStatus(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number"
  ) {
    return error.status;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  ) {
    return error.statusCode;
  }

  return undefined;
}

function readSafeErrorMessage(error: unknown) {
  if (!(error instanceof Error) || !error.message) {
    return undefined;
  }

  return error.message
    .replace(
      /([?&](?:key|api_key|x-goog-api-key)=)[^&\s]+/gi,
      "$1[redacted]",
    )
    .replace(/[A-Za-z0-9_-]{32,}/g, "[redacted]")
    .slice(0, 500);
}

export function normalizeProviderError(
  provider: ProviderName,
  error: unknown,
) {
  if (error instanceof ProviderError) {
    return error;
  }

  if (
    error instanceof DOMException &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  ) {
    return new ProviderError({
      provider,
      message: `${provider} request timed out.`,
      publicMessage: `${provider} took too long to respond. Try again.`,
      statusCode: 504,
      retryable: true,
      cause: error,
    });
  }

  const status = readErrorStatus(error);
  const providerMessage = readSafeErrorMessage(error);

  if (status === 401 || status === 403) {
    return new ProviderError({
      provider,
      message:
        providerMessage ??
        `${provider} rejected the configured credentials.`,
      publicMessage: `${provider} authentication failed on the server.`,
      statusCode: 503,
      cause: error,
    });
  }

  if (status === 429) {
    return new ProviderError({
      provider,
      message: providerMessage ?? `${provider} rate limit was exceeded.`,
      publicMessage: `${provider} is temporarily rate limited. Try again shortly.`,
      statusCode: 503,
      retryable: true,
      cause: error,
    });
  }

  return new ProviderError({
    provider,
    message: providerMessage ?? `${provider} request failed.`,
    publicMessage: `${provider} could not complete the request. Try again.`,
    statusCode: 502,
    retryable: true,
    cause: error,
  });
}
