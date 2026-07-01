import pool from "../config/db.js";

export const createEnquiry = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const [result] = await pool.query(
      "INSERT INTO enquiries (name, email, subject, message) VALUES (?, ?, ?, ?)",
      [name, email, subject, message]
    );

    res.status(201).json({ message: "Enquiry submitted successfully", id: result.insertId });
  } catch (error) {
    res.status(500).json({ message: "Submit enquiry failed", error: error.message });
  }
};

export const getEnquiries = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM enquiries ORDER BY created_at DESC");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Fetch enquiries failed", error: error.message });
  }
};

export const updateEnquiryStatus = async (req, res) => {
  try {
    const [result] = await pool.query(
      "UPDATE enquiries SET status = ? WHERE id = ?",
      [req.body.status, req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: "Enquiry not found" });
    }

    res.json({ message: "Enquiry updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Update enquiry failed", error: error.message });
  }
};