import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProfile() {
      try {
        const data = await apiRequest("/users/profile");
        setUser(data.user);
      } catch (err) {
        setError(err.message || "Unable to load profile.");
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, []);

  if (loading) {
    return (
      <section>
        <div className="vn-card">Loading profile...</div>
      </section>
    );
  }

  if (error) {
    return (
      <section>
        <div className="vn-card">
          <p className="store-error">{error}</p>
        </div>
      </section>
    );
  }

  if (!user) return null;

  const initials = (user.name || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const defaultAddress =
    user.addresses?.find((a) => a.isDefault) || user.addresses?.[0];

  return (
    <section>
      <div className="vn-page-head">
        <div>
          <h1>My Profile</h1>
        </div>
      </div>

      <div className="vn-card">
        <div className="vn-profile-top">
          <div className="vn-avatar">
            {user.profileImage ? (
              <img src={user.profileImage} alt={user.name} />
            ) : (
              initials
            )}
          </div>
          <div>
            <h2 className="vn-profile-name">{user.name}</h2>
            <p className="vn-page-subtitle">Customer Account</p>
          </div>
        </div>

        <div className="vn-info-section">
          <h2>Personal Information</h2>
          <div className="vn-info-row">
            <span className="vn-info-label">Full Name</span>
            <span>{user.name}</span>
          </div>
          <div className="vn-info-row">
            <span className="vn-info-label">Email</span>
            <span>{user.email}</span>
          </div>
          <div className="vn-info-row">
            <span className="vn-info-label">Phone</span>
            <span>{defaultAddress?.phone || "Not added yet"}</span>
          </div>
        </div>

        <div className="vn-info-section">
          <h2>Account Information</h2>
          <div className="vn-info-row">
            <span className="vn-info-label">Account Type</span>
            <span>{user.role === "admin" ? "Admin" : "Customer"}</span>
          </div>
          <div className="vn-info-row">
            <span className="vn-info-label">Account Status</span>
            <span>
              <span className="vn-status-pill">
                {user.status === "blocked" ? "Blocked" : "Active"}
              </span>
            </span>
          </div>
        </div>

        <div className="vn-summary-actions">
          <Link to="/profile/edit" className="vn-btn-soft">
            Edit Profile
          </Link>
        </div>
      </div>
    </section>
  );
}
