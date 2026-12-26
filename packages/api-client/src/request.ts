export type ApiTransport = (
  path: string,
  init?: RequestInit,
) => Promise<Response>;
export type ResponseParser<T> = (input: unknown) => T;

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(
      code === "INVALID_RESPONSE"
        ? "The server returned an invalid response."
        : "The request could not be completed.",
    );
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
  }
}

/** Platform transport owns origin, cookies and cancellation; mutations are never retried here. */
export function createApiClient(transport: ApiTransport) {
  return async function request<T>(
    path: string,
    parse: ResponseParser<T>,
    init?: RequestInit,
  ): Promise<T> {
    const response = await transport(path, init);
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new ApiRequestError(
        response.status,
        response.ok ? "INVALID_RESPONSE" : "HTTP_ERROR",
      );
    }
    if (!response.ok) {
      let code = "HTTP_ERROR";
      if (
        body &&
        typeof body === "object" &&
        "error" in body &&
        body.error &&
        typeof body.error === "object" &&
        "code" in body.error &&
        typeof body.error.code === "string" &&
        /^[A-Z][A-Z0-9_]*$/.test(body.error.code)
      ) {
        code = body.error.code;
      }
      throw new ApiRequestError(response.status, code);
    }
    try {
      return parse(body);
    } catch {
      throw new ApiRequestError(response.status, "INVALID_RESPONSE");
    }
  };
}
