import * as Print from 'expo-print';
import {readAsStringAsync,EncodingType,deleteAsync} from 'expo-file-system/legacy';
export async function makePdfBase64(html:string){
 const file=await Print.printToFileAsync({html});
 try{return await readAsStringAsync(file.uri,{encoding:EncodingType.Base64})}
 finally{await deleteAsync(file.uri,{idempotent:true}).catch(()=>{})}
}
