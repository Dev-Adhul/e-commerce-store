
import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";

const createSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const makeUniqueSlug = async (name, excludeId = null) => {
  const baseSlug = createSlug(name);
  let slug = baseSlug;
  let count = 1;

  while (
    await Product.exists({
      slug,
      ...(excludeId ? { _id: { $ne: excludeId } } : {})
    })
  ) {
    slug = `${baseSlug}-${count++}`;
  }

  return slug;
};

const validImages = (images) =>
  Array.isArray(images) &&
  images.every(
    (image) =>
      typeof image === "string" &&
      image.trim() &&
      /^https?:\/\/\S+$/i.test(image.trim())
  );

const productResponse = (product) => ({
  _id: product._id,
  name: product.name,
  price: product.price,
  stock: product.stock,
  description: product.description,
  category: product.category,
  brand: product.brand,
  sku: product.sku,
  images: product.images,
  isFeatured: product.isFeatured,
  isActive: product.isActive,
  createdAt: product.createdAt
});

export const getAdminProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = "",
      category,
      minPrice,
      maxPrice,
      sortBy = "createdAt",
      order = "desc"
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(50, Math.max(1, Number(limit) || 10));

    const filter = {};

    if (search.trim()) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
        { brand: { $regex: search.trim(), $options: "i" } },
        { sku: { $regex: search.trim(), $options: "i" } }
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
        Object.values(filter.price).some((value) => !Number.isFinite(value)) ||
        (filter.price.$gte !== undefined && filter.price.$gte < 0) ||
        (filter.price.$lte !== undefined && filter.price.$lte < 0) ||
        (filter.price.$gte !== undefined &&
          filter.price.$lte !== undefined &&
          filter.price.$gte > filter.price.$lte)
      ) {
        return res.status(400).json({
          message: "The request contains invalid or incomplete data."
        });
      }
    }

    const allowedSortFields = ["createdAt", "name", "price", "stock"];
    const safeSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";

    const sortOrder = order === "asc" ? 1 : -1;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("category", "name")
        .sort({ [safeSortBy]: sortOrder })
        .skip((currentPage - 1) * perPage)
        .limit(perPage),
      Product.countDocuments(filter)
    ]);

    return res.status(200).json({
      products: products.map((product) => ({
        ...productResponse(product),
        category: product.category
      })),
      pagination: {
        page: currentPage,
        limit: perPage,
        total,
        totalPages: Math.ceil(total / perPage)
      }
    });
  } catch (error) {
    console.error("Get admin products error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      category,
      stock,
      brand = "",
      sku = "",
      images = [],
      isFeatured = false
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !mongoose.isValidObjectId(category) ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0 ||
      !validImages(images) ||
      typeof isFeatured !== "boolean"
    ) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    const categoryExists = await Category.exists({
      _id: category,
      isActive: true
    });

    if (!categoryExists) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    const slug = await makeUniqueSlug(name);

    const product = await Product.create({
      name: name.trim(),
      slug,
      description: description.trim(),
      price: Number(price),
      category,
      stock: Number(stock),
      brand: String(brand).trim(),
      sku: String(sku).trim(),
      images: images.map((image) => image.trim()),
      isFeatured
    });

    return res.status(201).json({
      message: "Product created successfully.",
      product: {
        _id: product._id,
        name: product.name,
        price: product.price,
        stock: product.stock
      }
    });
  } catch (error) {
    console.error("Create product error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        message: "The requested product was not found."
      });
    }

    const {
      name,
      description,
      price,
      category,
      stock,
      brand,
      sku,
      images,
      isFeatured,
      isActive
    } = req.body;

    if (
      name !== undefined &&
      (typeof name !== "string" || !name.trim())
    ) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    if (
      description !== undefined &&
      (typeof description !== "string" || !description.trim())
    ) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    if (
      price !== undefined &&
      (!Number.isFinite(Number(price)) || Number(price) < 0)
    ) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    if (
      stock !== undefined &&
      (!Number.isInteger(Number(stock)) || Number(stock) < 0)
    ) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    if (
      category !== undefined &&
      !mongoose.isValidObjectId(category)
    ) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    if (
      images !== undefined &&
      !validImages(images)
    ) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    if (
      isFeatured !== undefined &&
      typeof isFeatured !== "boolean"
    ) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    if (
      isActive !== undefined &&
      typeof isActive !== "boolean"
    ) {
      return res.status(400).json({
        message: "The request contains invalid or incomplete data."
      });
    }

    if (
      name !== undefined &&
      name.trim().toLowerCase() !== product.name.toLowerCase()
    ) {
      product.name = name.trim();
      product.slug = await makeUniqueSlug(name, product._id);
    }

    if (description !== undefined) product.description = description.trim();
    if (price !== undefined) product.price = Number(price);
    if (stock !== undefined) product.stock = Number(stock);

    if (category !== undefined) {
      const categoryExists = await Category.exists({
        _id: category,
        isActive: true
      });

      if (!categoryExists) {
        return res.status(400).json({
          message: "The request contains invalid or incomplete data."
        });
      }

      product.category = category;
    }

    if (brand !== undefined) product.brand = String(brand).trim();
    if (sku !== undefined) product.sku = String(sku).trim().toUpperCase();
    if (images !== undefined) product.images = images.map((image) => image.trim());
    if (isFeatured !== undefined) product.isFeatured = isFeatured;
    if (isActive !== undefined) product.isActive = isActive;

    await product.save();

    return res.status(200).json({
      message: "Product updated successfully.",
      product: {
        _id: product._id,
        name: product.name,
        price: product.price,
        stock: product.stock
      }
    });
  } catch (error) {
    console.error("Update product error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(404).json({
        message: "The requested product was not found."
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        message: "The requested product was not found."
      });
    }

    product.isActive = false;
    await product.save();

    return res.status(200).json({
      message: "Product deactivated successfully.",
      isActive: false
    });
  } catch (error) {
    console.error("Delete product error:", error);
    return res.status(500).json({
      message: "An unexpected server error occurred."
    });
  }
};
