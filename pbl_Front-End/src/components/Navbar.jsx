import { Link, NavLink } from "react-router-dom";
import { Bookmark, Leaf, LogIn, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
export default function Navbar() {
 const [open,setOpen]=useState(false); const {user,logout}=useAuth();
 return <header className="navbar"><Link className="brand" to="/"><span className="brand-icon"><Leaf size={22}/></span><span>Jan<span className="brand-accent">Sahay</span><small>Government Scheme Awareness</small></span></Link>
 <button className="menu-toggle" onClick={()=>setOpen(!open)} aria-label="Toggle navigation">{open?<X/>:<Menu/>}</button>
 <nav className={open?"nav-links open":"nav-links"}><NavLink to="/schemes">Explore schemes</NavLink><NavLink to="/assistant">Assistant</NavLink><NavLink to="/saved"><Bookmark size={16}/> Saved</NavLink>{user?.role==="admin"&&<NavLink to="/admin/dashboard">Admin</NavLink>}{user?<button className="text-button" onClick={logout}><LogOut size={16}/> Sign out</button>:<NavLink to="/login"><LogIn size={16}/> Sign in</NavLink>}</nav></header>;
}
