import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
export default function ProtectedRoute({ children, admin=false }) { const {user}=useAuth(); const location=useLocation(); if(!user)return <Navigate to="/login" replace state={{from:location.pathname}}/>; if(admin&&user.role!=="admin")return <Navigate to="/" replace/>; return children || <Outlet/>; }
