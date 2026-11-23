import { Search } from "lucide-react";
export default function SearchBar({value,onChange,placeholder="Search schemes..."}){return <label className="search-input"><Search size={19}/><input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} aria-label="Search schemes"/></label>}
