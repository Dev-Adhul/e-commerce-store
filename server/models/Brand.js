
import mongoose from "mongoose";

const brandSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },

    description: {
      type: String,
      default: "",
      trim: true
    },

    logoUrl: {
      type: String,
      default: ""
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

brandSchema.index({ name: 1 });
brandSchema.index({ isActive: 1 });

const Brand = mongoose.model("Brand", brandSchema);

export default Brand;
