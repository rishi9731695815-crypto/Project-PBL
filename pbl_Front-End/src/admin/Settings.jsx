import { useTheme } from "../context/ThemeContext.jsx";
export default function Settings(){const {theme,toggleTheme}=useTheme();return <section><h1>Settings</h1><div className="form-card"><label><input type="checkbox" checked={theme==="dark"} onChange={toggleTheme}/> Use dark theme</label><p>Theme preference is saved in this browser.</p></div></section>}
