import { HttpErrorResponse } from '@angular/common/http';

/** Turns a failed HTTP call into a short message for the user. */
export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Cannot reach the server. Is the backend running?';
    }
    const body = err.error as { error?: string; fields?: Record<string, string> } | null;
    if (body?.fields) {
      return Object.entries(body.fields)
        .map(([field, msg]) => `${field}: ${msg}`)
        .join('; ');
    }
    if (body?.error) {
      return body.error;
    }
    return `Request failed (${err.status})`;
  }
  return 'Something went wrong';
}
