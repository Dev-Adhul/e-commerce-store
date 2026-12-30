import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import PasswordInput from "../components/PasswordInput";

export default function ChangePassword() {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const hasMinLen = newPassword.length >= 8;
  const hasCase = /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!hasMinLen || !hasCase || !hasNumber) {
      setError("Please satisfy all password requirements.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      setSaving(true);
      const data = await apiRequest("/users/change-password", {
        method: "PUT",
        body: JSON.stringify({ currentPassword, newPassword })
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage(data.message || "Password updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <div className="vn-page-head">
        <div>
          <h1>Change Password</h1>
          <p className="vn-page-subtitle">
            Please enter your current password to update your password.
          </p>
        </div>
      </div>

      <form className="vn-card" onSubmit={handleSubmit}>
        {error && <p className="store-error">{error}</p>}
        {message && <p className="store-success">{message}</p>}

        <label htmlFor="currentPassword">Current password</label>
        <PasswordInput
          id="currentPassword"
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />

        <label htmlFor="newPassword">New password</label>
        <PasswordInput
          id="newPassword"
          required
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />

        <div className="vn-password-rules">
          <span className={hasMinLen ? "is-met" : ""}>
            {hasMinLen ? "✓" : "○"} At least 8 characters
          </span>
          <span className={hasCase ? "is-met" : ""}>
            {hasCase ? "✓" : "○"} Include uppercase and lowercase letters
          </span>
          <span className={hasNumber ? "is-met" : ""}>
            {hasNumber ? "✓" : "○"} Include at least one number
          </span>
        </div>

        <label htmlFor="confirmPassword">Confirm new password</label>
        <PasswordInput
          id="confirmPassword"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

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
            {saving ? "Updating..." : "Update password"}
          </button>
        </div>
      </form>
    </section>
  );
}
