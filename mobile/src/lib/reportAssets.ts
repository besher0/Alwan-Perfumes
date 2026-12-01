import {Asset} from 'expo-asset';
import {readAsStringAsync,EncodingType} from 'expo-file-system/legacy';
export async function assetDataUri(module:number,mime:string):Promise<string>{
 const asset=await Asset.fromModule(module).downloadAsync();
 if(!asset.localUri)throw new Error('Asset not available locally');
 const base64=await readAsStringAsync(asset.localUri,{encoding:EncodingType.Base64});
 return 'data:'+mime+';base64,'+base64;
}
