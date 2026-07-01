import pool from "../config/db.js";

export const getDashboardStats = async (req, res) => {
  try {
    const [[posts]] = await pool.query("SELECT COUNT(*) AS totalPosts FROM posts");
    const [[published]] = await pool.query("SELECT COUNT(*) AS publishedPosts FROM posts WHERE status = 'published'");
    const [[enquiries]] = await pool.query("SELECT COUNT(*) AS totalEnquiries FROM enquiries");
    const [[users]] = await pool.query("SELECT COUNT(*) AS totalUsers FROM users");

    res.json({
      totalPosts: posts.totalPosts,
      publishedPosts: published.publishedPosts,
      totalEnquiries: enquiries.totalEnquiries,
      totalUsers: users.totalUsers
    });
  } catch (error) {
    res.status(500).json({ message: "Dashboard stats failed", error: error.message });
  }
};