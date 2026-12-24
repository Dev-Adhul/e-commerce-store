import { Navigate, Outlet } from "react-router-dom";
import { getToken, getAuthUser } from "../services/api";

function ProtectedRoute({ allowedRoles = ["user"] }) {
  const token = getToken();
  const user = getAuthUser();

  if (!token || !user) {
    return (
      <Navigate
        to={allowedRoles.includes("admin") ? "/admin/login" : "/login"}
        replace
      />
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to={allowedRoles.includes("admin") ? "/admin/login" : "/login"}
        replace
      />
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;
