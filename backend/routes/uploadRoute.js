const express = require("express")
const router = express.Router()
const upload = require("../middleware/upload")
const cloudinary = require("../config/cloudinary")

router.post("/upload", (req, res) => {

  // ✅ changed from "image" → "file"
  upload.single("file")(req, res, async function (err) {

    if (err) {
      return res.status(400).json({ message: "File too large or invalid" })
    }

    if (!req.file) {
      return res.status(400).json({ message: "No file selected" })
    }

    try {

      const stream = cloudinary.uploader.upload_stream(
        { resource_type: "auto", folder: "uploads" },
        (error, result) => {
          if (error) return res.status(500).json({ message: "Upload Failed" })
          res.json({ url: result.secure_url })
        }
      )

      stream.end(req.file.buffer)

    } catch {
      res.status(500).json({ message: "Server Error" })
    }

  })

})

module.exports = router