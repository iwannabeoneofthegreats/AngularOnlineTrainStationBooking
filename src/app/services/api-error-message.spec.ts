import { HttpErrorResponse } from '@angular/common/http';
import { getApiErrorMessage } from './api-error-message';

describe('getApiErrorMessage', () => {
  it('uses the server validation detail when available', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { errors: { password: ['Must include a special character.'] } },
    });

    expect(getApiErrorMessage(error, 'Check your details.')).toBe(
      'Password: Must include a special character.',
    );
  });

  it('uses a task-specific message instead of a status code', () => {
    const error = new HttpErrorResponse({ status: 409, error: 'Conflict' });

    expect(
      getApiErrorMessage(error, 'Try again.', {
        409: 'An account with this email already exists.',
      }),
    ).toBe('An account with this email already exists.');
  });

  it('uses the fallback when the server only returns a generic error', () => {
    const error = new HttpErrorResponse({ status: 500, error: { title: 'Internal Server Error' } });

    expect(getApiErrorMessage(error, 'We could not load your profile.')).toBe(
      'We could not load your profile.',
    );
  });
});
