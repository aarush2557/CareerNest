export const notFound = (req, res) => res.status(404).json({ message: `Route ${req.originalUrl} not found` });
export const errorHandler = (err, req, res, next) => {
  console.error(err);
  if (err.name === "MulterError") return res.status(400).json({ message: err.message });
  if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid record identifier" });
  if (err.code === 11000) return res.status(409).json({ message: "A record with this value already exists" });
  res.status(err.statusCode || 500).json({ message: err.message || "Internal server error" });
};
