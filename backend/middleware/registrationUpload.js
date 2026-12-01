import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, fieldSize: 16 * 1024, parts: 2 },
  fileFilter(req, file, callback) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(new Error("Choose a JPG, PNG or WebP picture."));
    }
    callback(null, true);
  },
}).single("picture");

export function registrationUpload(req, res, next) {
  if (!req.is("multipart/form-data")) return next();
  upload(req, res, error => {
    if (error) return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      message: error.code === "LIMIT_FILE_SIZE" ? "Choose a picture smaller than 5 MB." : "Choose one JPG, PNG or WebP picture and provide valid account details.",
    });
    try {
      const details = JSON.parse(req.body.details);
      if (!details || typeof details !== "object" || Array.isArray(details)) throw new Error("Invalid details");
      req.body = details;
    } catch {
      return res.status(400).json({ message: "Provide valid account details." });
    }
    next();
  });
}
