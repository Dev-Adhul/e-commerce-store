import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="container not-found-page">
      <h1>404 - Page Not Found</h1>
      <p>The page you are looking for does not exist or has been moved.</p>
      <Link to="/" className="primary-link">
        Back to Home
      </Link>
    </div>
  );
}
