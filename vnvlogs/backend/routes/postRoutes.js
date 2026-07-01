import express from "express";
import {
  createPost,
  deletePost,
  getAdminPosts,
  getFeaturedPosts,
  getPublishedPosts,
  getSinglePost,
  updatePost
} from "../controllers/postController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getPublishedPosts);
router.get("/featured", getFeaturedPosts);
router.get("/slug/:slug", getSinglePost);

router.get("/admin/all", protect, adminOnly, getAdminPosts);
router.post("/", protect, adminOnly, createPost);
router.put("/:id", protect, adminOnly, updatePost);
router.delete("/:id", protect, adminOnly, deletePost);

export default router;