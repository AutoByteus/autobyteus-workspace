export class MissingApiKeyError extends Error {
  readonly kind = 'missing_api_key' as const;
  readonly providerId: string;

  /** `message`: a fuller reason, when the key's source knows one. */
  constructor(
    providerId: string,
    message = `API key not provided for ${providerId}. Configure the ${providerId} API key before sending a request.`,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'MissingApiKeyError';
    this.providerId = providerId;
  }
}
