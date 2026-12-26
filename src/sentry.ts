/**
 * The part of the Sentry SDK the app uses. Importing this module rather than the package
 * lets the bundler drop the rest (session replay, feedback widget...).
 */
export {
  addBreadcrumb,
  browserTracingIntegration,
  captureException,
  captureMessage,
  createErrorHandler,
  httpClientIntegration,
  init,
  setTag,
  setUser,
  withScope,
} from '@sentry/angular';
