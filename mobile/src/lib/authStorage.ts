import * as SecureStore from 'expo-secure-store';
const KEY='alwan_owner_access_token';
export const readAccessToken=()=>SecureStore.getItemAsync(KEY);
export const saveAccessToken=(token:string)=>SecureStore.setItemAsync(KEY,token);
export const clearAccessToken=()=>SecureStore.deleteItemAsync(KEY);
