import { Router } from "express";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeRepo, uploadRepo } from "../controllers/analyzeController.js";
import { getReview } from "../controllers/reviewController.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Only /tmp is writable on Vercel's serverless filesystem.
const uploadDir = process.env.VERCEL
  ? path.join("/tmp", "uploads")
  : path.join(__dirname, "..", "..", "uploads");
const upload = multer({ dest: uploadDir });

const router = Router();

router.post("/analyze", analyzeRepo);
router.post("/upload", upload.single("project"), uploadRepo);
router.get("/review/:id", getReview);

export default router;
