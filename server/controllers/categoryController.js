import mongoose from "mongoose";
import Category from "../models/Category.js";

const createSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const getAdminCategories = async (req, res) => {
  try {
    const { search = "", page, limit } = req.query;

    const filter = {};

    if (search.trim()) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } }
      ];
    }

    const sort = { createdAt: -1 };

    // Preserve the original Postman response when no pagination is requested.
    if (page === undefined && limit === undefined) {
      const categories = await Category.find(filter)
        .sort(sort)
        .select("_id name slug description image isActive createdAt updatedAt");

      return res.status(200).json({ categories });
    }

    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, Number.parseInt(limit, 10) || 10)
    );

    const [categories, total] = await Promise.all([
      Category.find(filter)
        .sort(sort)
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize)
        .select("_id name slug description image isActive createdAt updatedAt"),
      Category.countDocuments(filter)
    ]);

    return res.status(200).json({
      categories,
      pagination: {
        page: currentPage,
        limit: pageSize,
        total,
        pages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    console.error("Get admin categories error:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { name, description = "", image = "" } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Invalid or incomplete request data."
      });
    }

    const cleanName = name.trim();
    const slug = createSlug(cleanName);

    const existingCategory = await Category.findOne({
      slug,
      isActive: true
    });

    if (existingCategory) {
      return res.status(400).json({
        message: "A category with this name already exists."
      });
    }

    const category = await Category.create({
      name: cleanName,
      slug,
      description: typeof description === "string" ? description.trim() : "",
      image: typeof image === "string" ? image.trim() : "",
      isActive: true
    });

    return res.status(201).json({
      message: "Category created successfully.",
      category: {
        _id: category._id,
        name: category.name,
        slug: category.slug,
        isActive: category.isActive
      }
    });
  } catch (error) {
    console.error("Create category error:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        message: "A category with this name already exists."
      });
    }

    return res.status(500).json({ message: "Internal server error." });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { name, description, image, isActive } = req.body;

    if (!mongoose.isValidObjectId(categoryId)) {
      return res.status(400).json({
        message: "Invalid or incomplete request data."
      });
    }

    const category = await Category.findById(categoryId);

    if (!category) {
      return res.status(404).json({
        message: "The requested resource was not found."
      });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          message: "Invalid or incomplete request data."
        });
      }

      const cleanName = name.trim();
      const slug = createSlug(cleanName);

      const duplicate = await Category.findOne({
        slug,
        _id: { $ne: categoryId }
      });

      if (duplicate) {
        return res.status(400).json({
          message: "A category with this name already exists."
        });
      }

      category.name = cleanName;
      category.slug = slug;
    }

    if (description !== undefined) {
      if (typeof description !== "string") {
        return res.status(400).json({
          message: "Invalid or incomplete request data."
        });
      }
      category.description = description.trim();
    }

    if (image !== undefined) {
      if (typeof image !== "string") {
        return res.status(400).json({
          message: "Invalid or incomplete request data."
        });
      }
      category.image = image.trim();
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          message: "Invalid or incomplete request data."
        });
      }
      category.isActive = isActive;
    }

    await category.save();

    return res.status(200).json({
      message: "Category updated successfully.",
      category: {
        _id: category._id,
        name: category.name,
        isActive: category.isActive
      }
    });
  } catch (error) {
    console.error("Update category error:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        message: "A category with this name already exists."
      });
    }

    return res.status(500).json({ message: "Internal server error." });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    if (!mongoose.isValidObjectId(categoryId)) {
      return res.status(400).json({
        message: "Invalid category ID."
      });
    }

    const category = await Category.findById(categoryId);

    if (!category) {
      return res.status(404).json({
        message: "The requested resource was not found."
      });
    }

    category.isActive = false;
    await category.save();

    return res.status(200).json({
      message: "Category deleted successfully."
    });
  } catch (error) {
    console.error("Delete category error:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};