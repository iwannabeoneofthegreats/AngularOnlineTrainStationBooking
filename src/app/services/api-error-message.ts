import { HttpErrorResponse } from '@angular/common/http';

type StatusMessages = Readonly<Partial<Record<number, string>>>;

const genericServerMessages = new Set([
  'bad request',
  'conflict',
  'forbidden',
  'internal server error',
  'not found',
  'one or more validation errors occurred',
  'request failed',
  'unauthorized',
  'unprocessable entity',
  'validation failed',
]);

export function getApiErrorMessage(
  error: unknown,
  fallback: string,
  statusMessages: StatusMessages = {},
): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }

  const serverMessage = extractServerMessage(error.error);
  if (serverMessage) {
    return serverMessage;
  }

  return statusMessages[error.status] ?? fallback;
}

function extractServerMessage(body: unknown): string | null {
  if (typeof body === 'string') {
    return isUsefulMessage(body) ? body.trim() : null;
  }

  if (!isRecord(body)) {
    return null;
  }

  const validationMessages = extractValidationMessages(body['errors']);
  if (validationMessages.length) {
    return validationMessages.join(' ');
  }

  for (const key of ['message', 'detail', 'title', 'error']) {
    const message = body[key];
    if (typeof message === 'string' && isUsefulMessage(message)) {
      return message.trim();
    }

    if (isRecord(message)) {
      const nestedMessage = extractServerMessage(message);
      if (nestedMessage) {
        return nestedMessage;
      }
    }

    if (Array.isArray(message)) {
      const usefulMessages = message.filter(
        (item): item is string => typeof item === 'string' && isUsefulMessage(item),
      );
      if (usefulMessages.length) {
        return usefulMessages.join(' ');
      }
    }
  }

  return null;
}

function extractValidationMessages(errors: unknown): string[] {
  if (!isRecord(errors)) {
    return [];
  }

  return Object.entries(errors).flatMap(([field, messages]) => {
    const values = Array.isArray(messages) ? messages : [messages];
    const usefulMessages = values.filter(
      (message): message is string => typeof message === 'string' && isUsefulMessage(message),
    );

    if (!usefulMessages.length) {
      return [];
    }

    const fieldLabel = field
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/^./, (character) => character.toUpperCase());
    const prefix = fieldLabel ? `${fieldLabel}: ` : '';

    return usefulMessages.map((message) => `${prefix}${message.trim()}`);
  });
}

function isUsefulMessage(message: string): boolean {
  const normalized = message.trim().replace(/[.!]$/, '').toLowerCase();
  return normalized.length > 0 && !genericServerMessages.has(normalized);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
