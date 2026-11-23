import { useEffect,useState } from "react";
import { getUsers } from "../services/api.js";
export default function ManageUsers(){const [users,setUsers]=useState([]);useEffect(()=>{getUsers().then(setUsers)},[]);return <section><h1>Manage users</h1><div className="admin-table">{users.map(u=><div className="admin-row" key={u.email}><span><b>{u.name||"Unnamed user"}</b><small>{u.email}</small></span><span>{u.role||"user"}</span></div>)}</div>{!users.length&&<p>No registered users yet.</p>}</section>}
