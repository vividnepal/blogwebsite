import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

const EnquiryModel = sequelize.define(
  "Enquiry",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false
    },
    subject: {
      type: DataTypes.STRING,
      allowNull: false
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    status: {
      type: DataTypes.STRING,
      defaultValue: "new"
    }
  },
  { timestamps: true }
);

const mapEnquiry = (i) => {
  if (!i) return null;
  const e = i.toJSON ? i.toJSON() : i;
  return {
    _id: e.id,
    id: e.id,
    name: e.name,
    email: e.email,
    subject: e.subject,
    message: e.message,
    status: e.status,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt
  };
};

export default {
  create: async (data) => {
    const e = await EnquiryModel.create({
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
      status: data.status || "new"
    });
    return mapEnquiry(e);
  },
  find: async (filter = {}) => {
    const where = {};
    const enquiries = await EnquiryModel.findAll({ where, order: [["createdAt", "DESC"]] });
    return enquiries.map(mapEnquiry);
  },
  findByIdAndUpdate: async (id, updates) => {
    await EnquiryModel.update(updates, { where: { id } });
    const e = await EnquiryModel.findByPk(id);
    return mapEnquiry(e);
  },
  Model: EnquiryModel
};