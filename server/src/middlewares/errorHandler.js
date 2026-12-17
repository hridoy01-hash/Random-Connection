export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Route ${req.method} ${req.originalUrl} was not found`
    }
  });
}

export function errorHandler(error, req, res, next) {
  void next;
  const status = error.statusCode ?? error.status ?? 500;
  const isProduction = process.env.NODE_ENV === "production";

  console.error({
    method: req.method,
    path: req.originalUrl,
    error: error.message,
    stack: isProduction ? undefined : error.stack
  });

  res.status(status).json({
    success: false,
    error: {
      code: error.code ?? "INTERNAL_ERROR",
      message: status >= 500 && isProduction ? "An unexpected error occurred" : error.message
    }
  });
}
