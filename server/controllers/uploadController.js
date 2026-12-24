import uploadToCloudinary from "../utils/uploadToCloudinary.js";

export const uploadProductImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: "Please select at least one image.",
      });
    }

    if (req.files.length > 5) {
      return res.status(400).json({
        message: "You can upload a maximum of 5 images.",
      });
    }

    const uploadedImages = await Promise.all(
      req.files.map((file) =>
        uploadToCloudinary(file.buffer, "voltnest/products")
      )
    );

    return res.status(200).json({
      message: "Images uploaded successfully.",
      images: uploadedImages,
    });
  } catch (error) {
    console.error("Product image upload error:", error);

    return res.status(500).json({
      message: "Failed to upload product images.",
    });
  }
};