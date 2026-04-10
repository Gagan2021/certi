export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./sentry.edge.config');
  }
}

export const onRequestError = async (
  err: Error,
  request: {
    path: string;
    method: string;
    headers: Headers;
  }
) => {
  // This will be called for all errors in the app
  // Sentry will automatically capture these
  console.error('Request error:', {
    error: err.message,
    path: request.path,
    method: request.method,
  });
};
