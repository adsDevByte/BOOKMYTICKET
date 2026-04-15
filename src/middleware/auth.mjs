import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "chai_aur_sql_secret_key_change_in_prod";

/**
 * Middleware to protect routes.
 * Expects: Authorization: Bearer <token>
 * On success, attaches req.user = { id, email, username }
 */
const authMiddleware = (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Access denied. No token provided. Please login first.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, email, username }
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token. Please login again.",
    });
  }
};

export { JWT_SECRET };
export default authMiddleware;
