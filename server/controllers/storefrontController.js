
import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";

export const getStoreCategories = async (_req, res) => {
  try {
    const categories = await Category.find({ isActive: true })
      .select("name slug isActive")
      .sort({ name: 1 });

    return res.json({ categories });
  } catch (error) {
    console.error("Get storefront categories:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const getStoreProducts = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const {
      search = "",
      category,
      minPrice,
      maxPrice,
      sortBy = "createdAt",
      order = "desc"
    } = req.query;

    // Only active products with available stock appear in catalogue listings.
    const filter = {
      isActive: true,
      stock: { $gt: 0 }
    };

    if (search.trim()) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
        { brand: { $regex: search.trim(), $options: "i" } }
      ];
    }

    if (category) {
      if (!mongoose.isValidObjectId(category)) {
        return res.status(400).json({
          message: "The request contains invalid or incomplete data."
        });
      }

      filter.category = category;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};

      if (minPrice !== undefined && minPrice !== "") {
        filter.price.$gte = Number(minPrice);
      }

      if (maxPrice !== undefined && maxPrice !== "") {
        filter.price.$lte = Number(maxPrice);
      }

      if (
        Object.values(filter.price).some(
          value => !Number.isFinite(value) || value < 0
        ) ||
        (
          filter.price.$gte !== undefined &&
          filter.price.$lte !== undefined &&
          filter.price.$gte > filter.price.$lte
        )
      ) {
        return res.status(400).json({
          message: "The request contains invalid or incomplete data."
        });
      }
    }

    const allowed = ["createdAt", "name", "price"];

    const sort = {
      [allowed.includes(sortBy) ? sortBy : "createdAt"]:
        order === "asc" ? 1 : -1
    };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("category", "name")
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit),

      Product.countDocuments(filter)
    ]);

    return res.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Get storefront products:", error);

    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const getStoreProduct = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) {
      return res.status(404).json({
        message: "The requested product was not found."
      });
    }

    // Keep out-of-stock product details accessible so the page
    // can display an unavailable/out-of-stock message.
    const product = await Product.findOne({
      _id: req.params.productId,
      isActive: true
    }).populate("category", "name");

    if (!product) {
      return res.status(404).json({
        message: "The requested product was not found."
      });
    }

    return res.json({
      success: true,
      product
    });
  } catch (error) {
    console.error("Get storefront product:", error);

    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const getFeaturedProducts = async (_req, res) => {
  try {
    const products = await Product.find({
      isActive: true,
      isFeatured: true,
      stock: { $gt: 0 }
    })
      .populate("category", "name")
      .sort({ createdAt: -1 })
      .limit(8);

    return res.json({ products });
  } catch (error) {
    console.error("Get featured products:", error);

    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};
