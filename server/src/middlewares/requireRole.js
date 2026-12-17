export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        error: { code: "FORBIDDEN", message: "Your admin role cannot perform this action" }
      });
    }
    return next();
  };
}
