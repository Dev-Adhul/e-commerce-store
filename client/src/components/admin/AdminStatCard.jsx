function AdminStatCard({
  label,
  title,
  value,
  description,
  subtitle,
  icon,
  accent = "green"
}) {
  const cardLabel = label || title;
  const cardDescription = description || subtitle;

  return (
    <article className={`admin-stat-card accent-${accent}`}>
      <div className="admin-stat-top">
        <span className="admin-stat-label">{cardLabel}</span>
        {icon && <span className="admin-stat-icon">{icon}</span>}
      </div>

      <div className="admin-stat-value">{value ?? "—"}</div>

      {cardDescription && (
        <div className="admin-stat-description">{cardDescription}</div>
      )}
    </article>
  );
}

export default AdminStatCard;
