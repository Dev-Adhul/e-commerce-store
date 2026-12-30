
import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    street: {
      type: String,
      required: true,
      trim: true
    },
    city: {
      type: String,
      required: true,
      trim: true
    },
    state: {
      type: String,
      required: true,
      trim: true
    },
    postalCode: {
      type: String,
      required: true,
      trim: true
    },
    country: {
      type: String,
      required: true,
      trim: true
    },
    isDefault: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    profileImage: {
      type: String,
      default: ""
    },

    phone: {
      type: String,
      trim: true,
      default: ""
    },

    gender: {
      type: String,
      enum: ["", "Male", "Female", "Other", "Prefer not to say"],
      default: ""
    },

    dob: {
      type: String,
      default: ""
    },

    isVerified: {
      type: Boolean,
      default: false
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },

    status: {
      type: String,
      enum: ["active", "blocked"],
      default: "active"
    },

    otpHash: {
      type: String,
      select: false
    },

    otpExpiresAt: {
      type: Date,
      select: false
    },

    resetTokenHash: {
      type: String,
      select: false
    },

    resetTokenExpiresAt: {
      type: Date,
      select: false
    },

    pendingEmail: {
      type: String
    },

    emailChangeOtpHash: {
      type: String,
      select: false
    },

    emailChangeOtpExpiresAt: {
      type: Date,
      select: false
    },

    addresses: [addressSchema]
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
