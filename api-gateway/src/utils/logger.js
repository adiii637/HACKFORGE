export const logger = {
  info: (message, meta = {}) => {
    console.log(`[GATEWAY-INFO] [${new Date().toISOString()}] ${message}`, Object.keys(meta).length ? meta : '');
  },
  warn: (message, meta = {}) => {
    console.warn(`[GATEWAY-WARN] [${new Date().toISOString()}] ${message}`, Object.keys(meta).length ? meta : '');
  },
  error: (message, error = {}) => {
    console.error(`[GATEWAY-ERROR] [${new Date().toISOString()}] ${message}`, error?.stack || error);
  },
  http: (req, res, duration) => {
    console.log(`[GATEWAY-HTTP] ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  },
};
