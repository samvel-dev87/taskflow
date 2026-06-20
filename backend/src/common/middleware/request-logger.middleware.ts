import pinoHttp from "pino-http";
import { logger } from "@common/logger";

export const requestLogger = pinoHttp({
  logger,
  customLogLevel(_req, res, err) {
    if (err || res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  customSuccessMessage(req, res) {
    return `${req.method} ${req.url} ${res.statusCode}`;
  },
  customErrorMessage(_req, _res, err) {
    return `Request failed: ${err.message}`;
  },
  serializers: {
    req(req) {
      return {
        id: req.id as string,
        method: req.method as string,
        url: req.url as string,
        remoteAddress: req.remoteAddress as string,
      };
    },
    res(res) {
      return {
        statusCode: res.statusCode as number,
      };
    },
  },
});
