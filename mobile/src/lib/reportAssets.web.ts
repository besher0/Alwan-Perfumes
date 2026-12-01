import {Asset} from 'expo-asset';
export async function assetDataUri(module:number,mime:string):Promise<string>{
 const asset=Asset.fromModule(module);
 const response=await fetch(asset.uri);
 if(!response.ok)throw new Error('Asset unavailable');
 const blob=new Blob([await response.arrayBuffer()],{type:mime});
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)});
}
