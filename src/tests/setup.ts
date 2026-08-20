import '@testing-library/jest-dom/vitest';

/**
 * jsdom has no canvas implementation, so every call to getContext logs a
 * "Not implemented" error and buries the real test output.
 *
 * Answering honestly — there is no WebGL context here — is not a workaround:
 * it is exactly the state the 2D fallback path exists for, and the integration
 * tests assert that path.
 */
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
