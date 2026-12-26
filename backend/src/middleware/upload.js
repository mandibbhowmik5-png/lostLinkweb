const multer = require("multer");

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    const err = new Error("Only JPEG, PNG, WebP, and GIF image files are allowed.");
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
};

const uploadItemImages = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per image
    files: 5,
  },
}).array("images", 5);

function handleUpload(req, res, next) {
  uploadItemImages(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "Image file is too large. Maximum allowed size is 5MB per image.",
        });
      }
      if (err.code === "LIMIT_FILE_COUNT") {
        return res.status(400).json({
          success: false,
          message: "Maximum of 5 images can be uploaded per item.",
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }
    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || "File upload error.",
    });
  });
}

module.exports = { handleUpload };
