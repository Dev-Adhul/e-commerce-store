
import uploadToCloudinary from "../utils/uploadToCloudinary.js";
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import {
  sendOtpEmail,
  sendPasswordResetEmail
} from "../utils/emailService.js";

const generateOtp = () =>
  crypto.randomInt(100000, 1000000).toString();

const hashValue = (value) =>
  crypto
    .createHash("sha256")
    .update(value + process.env.JWT_SECRET)
    .digest("hex");

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d"
  });

const sendAuthResponse = (res, user, statusCode = 200) => {
  const token = generateToken(user._id);

  res.status(statusCode).json({
    message: "Authentication successful",
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      profileImage: user.profileImage,
      isVerified: user.isVerified,
      role: user.role
    }
  });
};

// REGISTER
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required."
      });
    }

    if (name.trim().length < 2 || name.trim().length > 60) {
      return res.status(400).json({
        message: "Name must be between 2 and 60 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });
    }

    let user = await User.findOne({ email: normalizedEmail })
      .select("+otpHash +otpExpiresAt");

    if (user && user.isVerified) {
      return res.status(409).json({
        message: "An account with this email already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const otp = generateOtp();

    if (!user) {
      user = new User({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword
      });
    } else {
      user.name = name.trim();
      user.password = hashedPassword;
    }

    user.otpHash = hashValue(otp);
    user.otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await user.save();
    await sendOtpEmail(normalizedEmail, otp);

    res.status(201).json({
      message: "Registration started. Check your email for the OTP."
    });
  } catch (error) {
    console.error("Registration error:", error.message);
    res.status(500).json({
      message: "Unable to complete registration right now."
    });
  }
};

// VERIFY REGISTRATION OTP
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        message: "Email and OTP are required."
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      isVerified: false
    }).select("+otpHash +otpExpiresAt");

    if (!user || !user.otpHash || !user.otpExpiresAt) {
      return res.status(400).json({
        message: "Invalid verification request."
      });
    }

    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({
        message: "OTP has expired. Please request a new one."
      });
    }

    if (hashValue(otp) !== user.otpHash) {
      return res.status(400).json({
        message: "Incorrect OTP."
      });
    }

    user.isVerified = true;
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;

    await user.save();

    sendAuthResponse(res, user, 200);
  } catch (error) {
    console.error("OTP verification error:", error.message);
    res.status(500).json({
      message: "Unable to verify OTP right now."
    });
  }
};

// RESEND OTP
export const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required."
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      isVerified: false
    });

    if (!user) {
      return res.status(404).json({
        message: "No pending registration found for this email."
      });
    }

    const otp = generateOtp();

    user.otpHash = hashValue(otp);
    user.otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await user.save();
    await sendOtpEmail(user.email, otp);

    res.json({
      message: "A new OTP has been sent to your email."
    });
  } catch (error) {
    console.error("Resend OTP error:", error.message);
    res.status(500).json({
      message: "Unable to resend OTP right now."
    });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required."
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        message: "Please verify your email before logging in."
      });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        message: "Your account has been blocked."
      });
    }

    sendAuthResponse(res, user);
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({
      message: "Unable to log in right now."
    });
  }
};

// FORGOT PASSWORD
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required."
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      isVerified: true
    });

    // Do not reveal whether an email has an account.
    const message =
      "If an account exists, a password reset link has been sent.";

    if (!user) {
      return res.json({ message });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetTokenHash = hashValue(resetToken);
    user.resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await user.save();

    const resetUrl =
      `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

    await sendPasswordResetEmail(user.email, resetUrl);

    res.json({ message });
  } catch (error) {
    console.error("Forgot password error:", error.message);
    res.status(500).json({
      message: "Unable to process password reset right now."
    });
  }
};

// RESET PASSWORD
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters."
      });
    }

    const user = await User.findOne({
      resetTokenHash: hashValue(token),
      resetTokenExpiresAt: { $gt: new Date() }
    }).select("+resetTokenHash +resetTokenExpiresAt");

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired reset link."
      });
    }

    user.password = await bcrypt.hash(password, 12);
    user.resetTokenHash = undefined;
    user.resetTokenExpiresAt = undefined;

    await user.save();

    res.json({
      message: "Password has been reset successfully."
    });
  } catch (error) {
    console.error("Reset password error:", error.message);
    res.status(500).json({
      message: "Unable to reset password right now."
    });
  }
};



export const getProfile = async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      profileImage: req.user.profileImage,
      isVerified: req.user.isVerified,
      addresses: req.user.addresses
    }
  });
};

export const updateProfile = async (req, res) => {
  try {
    const { name, profileImage, phone, gender, dob } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60) {
        return res.status(400).json({
          message: "Name must be between 2 and 60 characters."
        });
      }

      req.user.name = name.trim();
    }

    if (phone !== undefined) {
      req.user.phone = typeof phone === "string" ? phone.trim() : "";
    }

    if (gender !== undefined) {
      const allowed = ["", "Male", "Female", "Other", "Prefer not to say"];
      req.user.gender = allowed.includes(gender) ? gender : "";
    }

    if (dob !== undefined) {
      req.user.dob = typeof dob === "string" ? dob.trim() : "";
    }

    if (profileImage !== undefined) {
      if (typeof profileImage !== "string" || profileImage.length > 2000000) {
        return res.status(400).json({
          message: "Invalid profile image."
        });
      }

      req.user.profileImage = profileImage;
    }

    await req.user.save();

    res.json({
      message: "Profile updated successfully.",
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        profileImage: req.user.profileImage,
        phone: req.user.phone || "",
        gender: req.user.gender || "",
        dob: req.user.dob || ""
      }
    });
  } catch (error) {
    console.error("Update profile error:", error.message);
    res.status(500).json({
      message: "Unable to update profile."
    });
  }
};
export const uploadProfileImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Please select a profile image."
      });
    }

    const uploadedImage = await uploadToCloudinary(
      req.file.buffer,
      "voltnest/profiles"
    );

    req.user.profileImage = uploadedImage.url;

    await req.user.save();

    res.json({
      message: "Profile image uploaded successfully.",
      profileImage: uploadedImage.url
    });
  } catch (error) {
    console.error("Profile image upload error:", error.message);

    res.status(500).json({
      message: "Unable to upload profile image."
    });
  }
};

// CHANGE PASSWORD
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Both current and new passwords are required."
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must contain at least 8 characters."
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect."
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({
      message: "Password changed successfully."
    });
  } catch (error) {
    console.error("Change password error:", error.message);
    res.status(500).json({
      message: "Unable to change password."
    });
  }
};


export const requestEmailChange = async (req, res) => {
  try {
    const { newEmail } = req.body;

    if (!newEmail) {
      return res.status(400).json({
        message: "New email is required."
      });
    }

    const normalizedEmail = newEmail.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address."
      });
    }

    if (normalizedEmail === req.user.email) {
      return res.status(400).json({
        message: "This is already your current email."
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    const otp = generateOtp();

    req.user.pendingEmail = normalizedEmail;
    req.user.emailChangeOtpHash = hashValue(otp);
    req.user.emailChangeOtpExpiresAt =
      new Date(Date.now() + 5 * 60 * 1000);

    await req.user.save();
    await sendOtpEmail(normalizedEmail, otp);

    res.json({
      message: "Verification OTP sent to your new email address."
    });
  } catch (error) {
    console.error("Email change request error:", error.message);
    res.status(500).json({
      message: "Unable to request email change."
    });
  }
};

export const verifyEmailChange = async (req, res) => {
  try {
    const { otp } = req.body;

    if (!otp) {
      return res.status(400).json({
        message: "OTP is required."
      });
    }

    const user = await User.findById(req.user._id)
      .select("+emailChangeOtpHash +emailChangeOtpExpiresAt");

    if (
      !user.pendingEmail ||
      !user.emailChangeOtpHash ||
      !user.emailChangeOtpExpiresAt
    ) {
      return res.status(400).json({
        message: "No pending email change found."
      });
    }

    if (user.emailChangeOtpExpiresAt < new Date()) {
      return res.status(400).json({
        message: "OTP has expired. Request a new one."
      });
    }

    if (hashValue(otp) !== user.emailChangeOtpHash) {
      return res.status(400).json({
        message: "Incorrect OTP."
      });
    }

    const emailTaken = await User.findOne({
      email: user.pendingEmail,
      _id: { $ne: user._id }
    });

    if (emailTaken) {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    user.email = user.pendingEmail;
    user.pendingEmail = undefined;
    user.emailChangeOtpHash = undefined;
    user.emailChangeOtpExpiresAt = undefined;

    await user.save();

    res.json({
      message: "Email changed successfully.",
      email: user.email
    });
  } catch (error) {
    console.error("Email change verification error:", error.message);
    res.status(500).json({
      message: "Unable to verify email change."
    });
  }
};


const validateAddress = (data) => {
  const fields = [
    "fullName",
    "phone",
    "street",
    "city",
    "state",
    "postalCode",
    "country"
  ];

  return fields.every(
    (field) =>
      typeof data[field] === "string" &&
      data[field].trim().length > 0
  );
};

export const addAddress = async (req, res) => {
  try {
    if (!validateAddress(req.body)) {
      return res.status(400).json({
        message: "Please provide all required address fields."
      });
    }

    const isFirstAddress = req.user.addresses.length === 0;

    req.user.addresses.push({
      ...req.body,
      isDefault: isFirstAddress
        ? true
        : Boolean(req.body.isDefault)
    });

    if (req.body.isDefault && !isFirstAddress) {
      const newAddressId =
        req.user.addresses[req.user.addresses.length - 1]._id;

      req.user.addresses.forEach((address) => {
        address.isDefault =
          address._id.toString() === newAddressId.toString();
      });
    }

    await req.user.save();

    res.status(201).json({
      message: "Address added successfully.",
      addresses: req.user.addresses
    });
  } catch (error) {
    console.error("Add address error:", error.message);
    res.status(500).json({
      message: "Unable to add address."
    });
  }
};

export const updateAddress = async (req, res) => {
  try {
    const { addressId } = req.params;

    if (!validateAddress(req.body)) {
      return res.status(400).json({
        message: "Please provide all required address fields."
      });
    }

    const address = req.user.addresses.id(addressId);

    if (!address) {
      return res.status(404).json({
        message: "Address not found."
      });
    }

    const wasDefault = address.isDefault;

    Object.assign(address, {
      fullName: req.body.fullName.trim(),
      phone: req.body.phone.trim(),
      street: req.body.street.trim(),
      city: req.body.city.trim(),
      state: req.body.state.trim(),
      postalCode: req.body.postalCode.trim(),
      country: req.body.country.trim()
    });

    if (req.body.isDefault === true) {
      req.user.addresses.forEach((item) => {
        item.isDefault = item._id.toString() === addressId;
      });
    } else {
      address.isDefault = wasDefault;
    }

    await req.user.save();

    res.json({
      message: "Address updated successfully.",
      addresses: req.user.addresses
    });
  } catch (error) {
    console.error("Update address error:", error.message);
    res.status(500).json({
      message: "Unable to update address."
    });
  }
};

export const deleteAddress = async (req, res) => {
  try {
    const { addressId } = req.params;

    const address = req.user.addresses.id(addressId);

    if (!address) {
      return res.status(404).json({
        message: "Address not found."
      });
    }

    const wasDefault = address.isDefault;

    address.deleteOne();

    if (wasDefault && req.user.addresses.length > 0) {
      req.user.addresses[0].isDefault = true;
    }

    await req.user.save();

    res.json({
      message: "Address deleted successfully.",
      addresses: req.user.addresses
    });
  } catch (error) {
    console.error("Delete address error:", error.message);
    res.status(500).json({
      message: "Unable to delete address."
    });
  }
};

export const setDefaultAddress = async (req, res) => {
  try {
    const { addressId } = req.params;

    const address = req.user.addresses.id(addressId);

    if (!address) {
      return res.status(404).json({
        message: "Address not found."
      });
    }

    req.user.addresses.forEach((item) => {
      item.isDefault = item._id.toString() === addressId;
    });

    await req.user.save();

    res.json({
      message: "Default address updated.",
      addresses: req.user.addresses
    });
  } catch (error) {
    console.error("Set default address error:", error.message);
    res.status(500).json({
      message: "Unable to set default address."
    });
  }
};


export const getAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
    );

    const search = (req.query.search || "").trim();

    const filter = {
      role: "user"
    };

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } }
      ];
    }

    const totalUsers = await User.countDocuments(filter);

    const users = await User.find(filter)
      .select("name email profileImage isVerified status createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      users,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        totalUsers,
        limit
      }
    });
  } catch (error) {
    console.error("Get users error:", error.message);
    res.status(500).json({
      message: "Unable to retrieve users."
    });
  }
};

export const toggleUserBlock = async (req, res) => {
  try {
    const { userId } = req.params;

    if (userId === req.user._id.toString()) {
      return res.status(400).json({
        message: "You cannot block your own account."
      });
    }

    const user = await User.findOne({
      _id: userId,
      role: "user"
    });

    if (!user) {
      return res.status(404).json({
        message: "Customer not found."
      });
    }

    user.status =
      user.status === "blocked" ? "active" : "blocked";

    await user.save();

    res.json({
      message: `Customer ${user.status === "blocked" ? "blocked" : "unblocked"} successfully.`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        status: user.status
      }
    });
  } catch (error) {
    console.error("Toggle user block error:", error.message);
    res.status(500).json({
      message: "Unable to update customer status."
    });
  }
};

