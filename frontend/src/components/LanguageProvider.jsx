import {createContext,useContext,useState,useEffect} from "react";
import {accountLocal} from "../services/accountStorage";
import {normalizeLanguage,translate} from "../services/language.mjs";
const Context=createContext(null);
export const useLanguage=()=>useContext(Context);
export default function LanguageProvider({children}){const [lang,setLang]=useState(()=>{try{return normalizeLanguage(accountLocal.getItem("language"))}catch{return "en"}});useEffect(()=>{document.documentElement.lang=lang;try{accountLocal.setItem("language",lang)}catch{};return()=>{document.documentElement.lang="en"}},[lang]);return <Context.Provider value={{lang,setLang,t:key=>translate(key,lang)}}>{children}</Context.Provider>}
export function LanguageSelector(){const {lang,setLang}=useLanguage();return <label>Language / भाषा <select value={lang} onChange={e=>setLang(normalizeLanguage(e.target.value))}><option value="en">English</option><option value="hi">हिंदी</option><option value="mr">मराठी</option></select></label>}
