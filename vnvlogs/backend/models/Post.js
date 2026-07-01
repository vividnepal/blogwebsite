import { DataTypes } from "sequelize";
import User from "./User.js";
import { sequelize } from "../config/db.js";

const PostModel = sequelize.define(
	"Post",
	{
		id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
		title: { type: DataTypes.STRING, allowNull: false },
		slug: { type: DataTypes.STRING, allowNull: false, unique: true },
		excerpt: { type: DataTypes.TEXT, allowNull: false },
		content: { type: DataTypes.TEXT, allowNull: false },
		coverImage: { type: DataTypes.STRING, defaultValue: "" },
		category: { type: DataTypes.STRING, allowNull: false },
		tags: { type: DataTypes.JSON, defaultValue: [] },
		videoUrl: { type: DataTypes.STRING, defaultValue: "" },
		status: { type: DataTypes.STRING, defaultValue: "draft" },
		featured: { type: DataTypes.BOOLEAN, defaultValue: false },
		authorId: { type: DataTypes.INTEGER, allowNull: false },
		views: { type: DataTypes.INTEGER, defaultValue: 0 }
	},
	{ timestamps: true }
);

PostModel.belongsTo(User.Model, { foreignKey: "authorId", as: "author" });

const mapPost = (instance) => {
	if (!instance) return null;
	const p = instance.toJSON ? instance.toJSON() : instance;
	return {
		_id: p.id,
		id: p.id,
		title: p.title,
		slug: p.slug,
		excerpt: p.excerpt,
		content: p.content,
		coverImage: p.coverImage,
		category: p.category,
		tags: p.tags || [],
		videoUrl: p.videoUrl,
		status: p.status,
		featured: p.featured,
		author: p.author ? { id: p.author.id || p.authorId, name: p.author.name } : { id: p.authorId },
		views: p.views,
		createdAt: p.createdAt,
		updatedAt: p.updatedAt
	};
};

export default {
	create: async (data) => {
		const payload = {
			title: data.title,
			slug: data.slug,
			excerpt: data.excerpt,
			content: data.content,
			coverImage: data.coverImage,
			category: data.category,
			tags: Array.isArray(data.tags) ? data.tags : [],
			videoUrl: data.videoUrl,
			status: data.status,
			featured: data.featured,
			authorId: data.author || data.authorId,
			views: data.views || 0
		};
		const p = await PostModel.create(payload);
		return mapPost(await PostModel.findByPk(p.id, { include: [{ model: User.Model, as: "author", attributes: ["id", "name"] }] }));
	},
	findOne: async (filter) => {
		const where = {};
		if (filter?.slug) where.slug = filter.slug;
		if (filter?.status) where.status = filter.status;
		const p = await PostModel.findOne({ where, include: [{ model: User.Model, as: "author", attributes: ["id", "name"] }] });
		return mapPost(p);
	},
	find: async (filter = {}, options = {}) => {
		const where = {};
		if (filter?.status) where.status = filter.status;
		if (filter?.featured !== undefined) where.featured = filter.featured;
		const order = [["createdAt", "DESC"]];
		const posts = await PostModel.findAll({ where, include: [{ model: User.Model, as: "author", attributes: ["id", "name"] }], order, limit: options.limit });
		return posts.map(mapPost);
	},
	findById: async (id) => {
		const p = await PostModel.findByPk(id, { include: [{ model: User.Model, as: "author", attributes: ["id", "name"] }] });
		return mapPost(p);
	},
	updateById: async (id, updates) => {
		await PostModel.update(updates, { where: { id } });
		const p = await PostModel.findByPk(id, { include: [{ model: User.Model, as: "author", attributes: ["id", "name"] }] });
		return mapPost(p);
	},
	deleteById: async (id) => {
		return await PostModel.destroy({ where: { id } });
	},
	incrementViewsBySlug: async (slug) => {
		const p = await PostModel.findOne({ where: { slug } });
		if (!p) return null;
		p.views = (p.views || 0) + 1;
		await p.save();
		return mapPost(await PostModel.findByPk(p.id, { include: [{ model: User.Model, as: "author", attributes: ["id", "name"] }] }));
	},
	Model: PostModel
};

