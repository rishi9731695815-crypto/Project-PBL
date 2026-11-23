import { useEffect,useState } from "react";
import { getSchemes } from "../services/api.js";
export default function ManageCategories(){const [counts,setCounts]=useState({});useEffect(()=>{getSchemes().then(all=>setCounts(all.reduce((a,s)=>(a[s.category]=(a[s.category]||0)+1,a),{})))},[]);return <section><h1>Categories</h1><p>Categories are derived from the schemes in the catalogue.</p><div className="admin-table">{Object.entries(counts).map(([name,count])=><div className="admin-row" key={name}><b>{name}</b><span>{count} scheme{count===1?"":"s"}</span></div>)}</div></section>}
