import React, {createContext,useContext,useEffect,useMemo,useState} from 'react';
import {readAccessToken,saveAccessToken,clearAccessToken} from '../lib/authStorage';
import { api } from '../lib/api';

type AuthType={token:string|null;ready:boolean;login:(username:string,password:string)=>Promise<void>;logout:()=>Promise<void>};
const AuthContext=createContext<AuthType|null>(null);
export function AuthProvider({children}:{children:React.ReactNode}){
 const [token,setToken]=useState<string|null>(null);const [ready,setReady]=useState(false);
 useEffect(()=>{(async()=>{try{setToken(await readAccessToken());}catch{}finally{setReady(true)}})()},[]);
 const value=useMemo<AuthType>(()=>({
  token,ready,
  async login(username,password){const result=await api.login(username,password);await saveAccessToken(result.accessToken);setToken(result.accessToken);},
  async logout(){try{await clearAccessToken()}finally{setToken(null)}},
 }),[token,ready]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){const ctx=useContext(AuthContext);if(!ctx)throw new Error('AuthProvider missing');return ctx;}
