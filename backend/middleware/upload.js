const multer = require("multer")

const storage = multer.memoryStorage()

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // video safe

  fileFilter: (req, file, cb) => {

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/webm",
      "video/quicktime",
      "video/x-matroska"
    ]

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error("Invalid file type"), false)
    }
  }
})

module.exports = upload