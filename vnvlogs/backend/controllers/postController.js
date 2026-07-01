import slugify from "slugify";
import pool from "../config/db.js";

export const createPost = async (req, res) => {
  try {
    const { title, excerpt, content, coverImage, category, tags, videoUrl, status, featured } = req.body;

    if (!title || !excerpt || !content || !category) {
      return res.status(400).json({ message: "Title, excerpt, content and category are required" });
    }

    let baseSlug = slugify(title, { lower: true, strict: true });
    let slug = baseSlug;
    let count = 1;

    while (true) {
      const [rows] = await pool.query("SELECT id FROM posts WHERE slug = ? LIMIT 1", [slug]);
      if (!rows.length) break;
      slug = `${baseSlug}-${count++}`;
    }

    const [result] = await pool.query(
      `INSERT INTO posts
      (title, slug, excerpt, content, cover_image, category, tags, video_url, status, featured, author_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        slug,
        excerpt,
        content,
        coverImage || "",
        category,
        JSON.stringify(Array.isArray(tags) ? tags : []),
        videoUrl || "",
        status || "draft",
        featured ? 1 : 0,
        req.user.id
      ]
    );

    res.status(201).json({ message: "Post created", id: result.insertId, slug });
  } catch (error) {
    res.status(500).json({ message: "Create post failed", error: error.message });
  }
};

export const getPublishedPosts = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, u.name AS author_name
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE p.status = 'published'
      ORDER BY p.created_at DESC
    `);

    const posts = rows.map((post) => ({
      ...post,
      tags: post.tags ? JSON.parse(post.tags) : []
    }));

    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: "Fetch posts failed", error: error.message });
  }
};

export const getFeaturedPosts = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, u.name AS author_name
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE p.status = 'published' AND p.featured = 1
      ORDER BY p.created_at DESC
      LIMIT 3
    `);

    const posts = rows.map((post) => ({
      ...post,
      tags: post.tags ? JSON.parse(post.tags) : []
    }));

    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: "Fetch featured posts failed", error: error.message });
  }
};

export const getSinglePost = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, u.name AS author_name
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE p.slug = ? AND p.status = 'published'
      LIMIT 1
    `, [req.params.slug]);

    if (!rows.length) {
      return res.status(404).json({ message: "Post not found" });
    }

    await pool.query("UPDATE posts SET views = views + 1 WHERE id = ?", [rows[0].id]);

    const post = {
      ...rows[0],
      tags: rows[0].tags ? JSON.parse(rows[0].tags) : []
    };

    res.json(post);
  } catch (error) {
    res.status(500).json({ message: "Fetch single post failed", error: error.message });
  }
};

export const getAdminPosts = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, u.name AS author_name
      FROM posts p
      JOIN users u ON p.author_id = u.id
      ORDER BY p.created_at DESC
    `);

    const posts = rows.map((post) => ({
      ...post,
      tags: post.tags ? JSON.parse(post.tags) : []
    }));

    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: "Fetch admin posts failed", error: error.message });
  }
};

export const updatePost = async (req, res) => {
  try {
    const { title, excerpt, content, coverImage, category, tags, videoUrl, status, featured } = req.body;

    const [rows] = await pool.query("SELECT * FROM posts WHERE id = ? LIMIT 1", [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Post not found" });

    const existing = rows[0];
    const updates = {
      title: title ?? existing.title,
      excerpt: excerpt ?? existing.excerpt,
      content: content ?? existing.content,
      cover_image: coverImage ?? existing.cover_image,
      category: category ?? existing.category,
      tags: JSON.stringify(Array.isArray(tags) ? tags : (existing.tags ? JSON.parse(existing.tags) : [])),
      video_url: videoUrl ?? existing.video_url,
      status: status ?? existing.status,
      featured: typeof featured === "boolean" ? (featured ? 1 : 0) : existing.featured
    };

    if (title && title !== existing.title) {
      // regenerate slug
      let baseSlug = slugify(title, { lower: true, strict: true });
      let slug = baseSlug;
      let count = 1;
      while (true) {
        const [srows] = await pool.query("SELECT id FROM posts WHERE slug = ? AND id != ? LIMIT 1", [slug, req.params.id]);
        if (!srows.length) break;
        slug = `${baseSlug}-${count++}`;
      }
      updates.slug = slug;
    }

    const setParts = Object.keys(updates).map((k) => `${k} = ?`).join(', ');
    const values = Object.keys(updates).map((k) => updates[k]);
    values.push(req.params.id);

    await pool.query(`UPDATE posts SET ${setParts}, updated_at = NOW() WHERE id = ?`, values);

    const [updatedRows] = await pool.query("SELECT p.*, u.name AS author_name FROM posts p JOIN users u ON p.author_id = u.id WHERE p.id = ? LIMIT 1", [req.params.id]);
    if (!updatedRows.length) return res.status(404).json({ message: "Post not found after update" });

    const post = updatedRows[0];
    post.tags = post.tags ? JSON.parse(post.tags) : [];
    res.json(post);
  } catch (error) {
    res.status(500).json({ message: "Update post failed", error: error.message });
  }
};

export const deletePost = async (req, res) => {
  try {
    const [result] = await pool.query("DELETE FROM posts WHERE id = ?", [req.params.id]);

    if (!result.affectedRows) {
      return res.status(404).json({ message: "Post not found" });
    }

    res.json({ message: "Post deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Delete post failed", error: error.message });
  }
};