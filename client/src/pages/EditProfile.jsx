import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function EditProfile() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("");
  const [dob, setDob] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProfile() {
      try {
        const data = await apiRequest("/users/profile");
        const user = data.user || {};
        const parts = (user.name || "").trim().split(/\s+/);
        setFirstName(parts[0] || "");
        setLastName(parts.slice(1).join(" ") || "");
        setEmail(user.email || "");
        setPhone(
          user.phone ||
            user.addresses?.find((a) => a.isDefault)?.phone ||
            user.addresses?.[0]?.phone ||
            ""
        );
        setGender(user.gender || "");
        setDob(user.dob || "");
        setImage(user.profileImage || "");
      } catch (err) {
        setError(err.message || "Unable to load profile.");
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, []);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please select a JPG or PNG image.", "error");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("Image must be 2MB or smaller.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setError("");
    const fullName = [firstName.trim(), lastName.trim()]
      .filter(Boolean)
      .join(" ");
    if (fullName.length < 2) {
      setError("Please enter your full name.");
      return;
    }

    try {
      setSaving(true);
      await apiRequest("/users/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: fullName,
          profileImage: image,
          phone: phone.trim(),
          gender,
          dob
        })
      });
      showToast("Profile updated successfully.");
      navigate("/profile");
    } catch (err) {
      setError(err.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const initials = `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase() || "U";

  return (
    <section>
      <div className="vn-breadcrumb">
        <Link to="/profile">← Back to My Profile</Link>
      </div>

      <div className="vn-page-head">
        <div>
          <h1>Edit Profile</h1>
        </div>
      </div>

      {loading ? (
        <div className="vn-card">Loading profile...</div>
      ) : (
        <form className="vn-card" onSubmit={handleSave}>
          {error && <p className="store-error">{error}</p>}

          <div className="vn-photo-bar">
            <div className="vn-photo-bar-left">
              <div className="vn-avatar">
                {image ? <img src={image} alt="Profile preview" /> : initials}
              </div>
              <div>
                <strong className="vn-profile-name">Profile Photo</strong>
                <p className="vn-page-subtitle">
                  Upload a new profile picture (JPG or PNG, max 2MB)
                </p>
              </div>
            </div>

            <div className="vn-item-actions">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={handlePhotoChange}
              />
              <button
                type="button"
                className="vn-btn-soft"
                onClick={() => fileInputRef.current?.click()}
              >
                Change Photo
              </button>
              {image && (
                <button
                  type="button"
                  className="vn-btn-outline"
                  onClick={() => setImage("")}
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <hr className="vn-modal-divider" />

          <div className="vn-edit-grid">
            <label>
              First Name
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                required
              />
            </label>

            <label>
              Last Name
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
              />
            </label>

            <label>
              Email
              <input type="email" value={email} disabled />
            </label>

            <label>
              Phone
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98470 11223"
              />
            </label>

            <label>
              Gender
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </label>

            <label>
              Date of Birth
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
              />
            </label>
          </div>

          <hr className="vn-modal-divider" />

          <div className="vn-item-actions vn-actions-end">
            <button
              type="button"
              className="vn-btn-outline"
              onClick={() => navigate("/profile")}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="vn-btn-primary"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
