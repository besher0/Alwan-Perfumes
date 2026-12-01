import { Platform } from 'react-native';
import { ArchivedCustomer, CustomerResolution, EditPurchaseOperation, Customer, CustomerAnalytics, DashboardData, NewPurchaseDto, NewPurchaseBatchDto, CustomerShare, Note, PageResult, Purchase } from './types';
import { noteLabel } from './notes';

// Expo replaces this public environment variable at bundle time.
// Keep its type local to the mobile module (no Node.js runtime dependency).
declare const process: { readonly env: { readonly EXPO_PUBLIC_API_URL?: string } };

export const API_BASE=(process.env.EXPO_PUBLIC_API_URL || (Platform.OS==='web'?'/api':'https://elwan-perfumes-backend.duckdns.org/api')).replace(/\/$/,'');
export class ApiError extends Error { constructor(public status:number,message:string,public details?:unknown){super(message);this.name='ApiError';} }

async function request<T>(path:string, token:string|undefined, method='GET', body?:unknown):Promise<T>{
  let response:Response;
  try {
    response=await fetch(API_BASE+path,{
      method,headers:{'Accept':'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{'Authorization':'Bearer '+token}:{})},
      ...(body!==undefined?{body:JSON.stringify(body)}:{}),
    });
  } catch {
    throw new ApiError(0,'تعذر الاتصال بالخادم. تأكد من عنوان API وأن الجهاز متصل بالشبكة.');
  }
  const data=await response.json().catch(()=>null);
  if(!response.ok){
    const raw=data?.message;
    const message=Array.isArray(raw)?raw.join('، '):typeof raw==='string'?raw:'حدث خطأ أثناء معالجة الطلب';
    throw new ApiError(response.status,message,data);
  }
  return data as T;
}

const queryString=(search:string,page:number,pageSize:number)=>{
  return '?search='+encodeURIComponent(search)+'&page='+page+'&pageSize='+pageSize;
};


// The previous API returned arrays; the paginated API returns a PageResult.
// Validate at the network boundary so a successful but unexpected response
// cannot put undefined into list state and crash any consuming screen.
const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const isStringList=(value:unknown):value is string[]=>Array.isArray(value)&&value.every(v=>typeof v==='string');
const isCustomerItem=(value:unknown):value is Customer=>isRecord(value)&&
  typeof value.id==='string'&&typeof value.name==='string'&&typeof value.phone==='string'&&
  typeof value.createdAt==='string'&&isStringList(value.favoriteNoteIds)&&
  (value.purchaseCount===undefined||typeof value.purchaseCount==='number')&&
  (value.averageRating===undefined||typeof value.averageRating==='number');
const isPurchaseItem=(value:unknown):value is Purchase=>isRecord(value)&&
  typeof value.id==='string'&&typeof value.customerId==='string'&&typeof value.perfumeName==='string'&&
  typeof value.purchasedAt==='string'&&typeof value.createdAt==='string'&&typeof value.rating==='number'&&
  typeof value.primaryNoteId==='string'&&isStringList(value.noteIds);
const validInteger=(value:unknown,min:number):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min;
const invalidList=()=>new ApiError(200,'استجابة الخادم غير متوافقة مع التطبيق. يرجى تحديث الخادم وإعادة المحاولة.');

function normalizePage<T>(raw:unknown,page:number,pageSize:number,isItem:(value:unknown)=>value is T,match:(item:T)=>boolean):PageResult<T>{
  const checkedItems=(value:unknown):T[]=>{
    if(!Array.isArray(value)||!value.every(isItem))throw invalidList();
    return value;
  };
  if(Array.isArray(raw)){
    const rows=checkedItems(raw).filter(match);
    return {items:rows.slice((page-1)*pageSize,page*pageSize),total:rows.length,page,pageSize,totalPages:Math.ceil(rows.length/pageSize)};
  }
  if(!isRecord(raw))throw invalidList();
  const items=checkedItems(raw.items);
  const {total,page:responsePage,pageSize:responseSize,totalPages}=raw;
  if(!validInteger(total,0)||!validInteger(responsePage,1)||!validInteger(responseSize,1)||!validInteger(totalPages,0))throw invalidList();
  return {items,total,page:responsePage,pageSize:responseSize,totalPages};
}

const searchText=(value:string)=>value.trim().slice(0,100).toLowerCase();
const contains=(value:string|undefined,query:string)=>typeof value==='string'&&value.toLowerCase().includes(query);
const phoneMatches=(phone:string|undefined,query:string)=>{
  const digits=query.replace(/\D/g,'');
  return !!digits&&typeof phone==='string'&&phone.replace(/\D/g,'').includes(digits);
};
const customerMatches=(customer:Customer,search:string)=>{
  const q=searchText(search);
  return !q||contains(customer.name,q)||phoneMatches(customer.phone,q);
};
const purchaseMatches=(purchase:Purchase,search:string)=>{
  const q=searchText(search);
  return !q||contains(purchase.perfumeName,q)||contains(purchase.customer?.name,q)||
    phoneMatches(purchase.customer?.phone,q)||purchase.noteIds.some(id=>contains(noteLabel(id),q)||contains(id,q));
};

export type WhatsAppStatus={state:string;qr:string|null};
async function sendWhatsAppPdf(token:string,id:string,pdf:string){
  if(pdf.length>20*1024*1024)throw new ApiError(413,'حجم PDF يتجاوز 15 ميغابايت.');
  let response:Response;
  try{
    response=await fetch(API_BASE+'/whatsapp/customers/'+encodeURIComponent(id)+'/pdf',{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/octet-stream','Accept':'application/json'},body:pdf
    });
  }catch{throw new ApiError(0,'تعذر تأكيد الإرسال. تحقق من محادثة الزبون قبل إعادة المحاولة.')}
  const data=await response.json().catch(()=>null);
  if(!response.ok||data?.success!==true)throw new ApiError(response.status,typeof data?.message==='string'?data.message:'تعذر تأكيد الإرسال. تحقق من المحادثة قبل إعادة المحاولة.');
  return data as {success:true;messageId:string};
}

export function archivedCustomerError(error:unknown):ArchivedCustomer|null{
  if(!(error instanceof ApiError)||error.status!==409||!isRecord(error.details)||error.details.code!=='CUSTOMER_ARCHIVED')return null;
  const a=error.details.archived;
  if(!isRecord(a)||typeof a.id!=='string'||typeof a.name!=='string'||typeof a.phone!=='string'||typeof a.deletedAt!=='string'||typeof a.purchaseCount!=='number')return null;
  return {id:a.id,name:a.name,phone:a.phone,deletedAt:a.deletedAt,purchaseCount:a.purchaseCount};
}
export const api={
  whatsappStatus:async(token:string)=>{
    let status:WhatsAppStatus;
    try{status=await request<WhatsAppStatus>('/whatsapp/status',token)}
    catch(e){if(e instanceof ApiError&&e.status===404)throw new ApiError(404,'مسار خدمة واتساب غير موجود في الباك إند الحالي. تأكد من تحديث الباك إند وعنوان API.');throw e}
    if(!status||typeof status.state!=='string')throw new ApiError(200,'استجابة خدمة واتساب غير صالحة. تأكد من عنوان API وتحديث الباك إند.');
    return status;
  },
  sendWhatsAppPdf,
  login:(username:string,password:string)=>request<{accessToken:string;owner:{id:string;username:string}}>('/auth/login',undefined,'POST',{username,password}),
  notes:(token:string)=>request<Note[]>('/notes',token),
  dashboard:(token:string)=>request<DashboardData>('/dashboard',token),
  customers:async(token:string,search='',page=1,pageSize=12)=>normalizePage(await request<unknown>('/customers'+queryString(search,page,pageSize),token),page,pageSize,isCustomerItem,c=>customerMatches(c,search)),
  customer:(token:string,id:string)=>request<Customer>('/customers/'+id,token),
  createCustomer:(token:string,input:{name:string;phone:string;favoriteNoteIds:string[];privateNote?:string})=>request<Customer>('/customers',token,'POST',input),
  resolveCustomer:(token:string,input:{name:string;phone:string;favoriteNoteIds:string[];privateNote?:string}&CustomerResolution)=>request<Customer>('/customers/resolve-archived',token,'POST',input),
  updateCustomer:(token:string,id:string,input:{name:string;phone:string;privateNote:string})=>request<Customer>('/customers/'+encodeURIComponent(id),token,'PATCH',input),
  deleteCustomer:(token:string,id:string)=>request<{success:boolean}>('/customers/'+encodeURIComponent(id),token,'DELETE'),
  updateFavorites:(token:string,id:string,noteIds:string[])=>request<Customer>('/customers/'+id+'/favorites',token,'PATCH',{noteIds}),
  purchases:async(token:string,search='',page=1,pageSize=15)=>normalizePage(await request<unknown>('/purchases'+queryString(search,page,pageSize),token),page,pageSize,isPurchaseItem,p=>purchaseMatches(p,search)),
  purchaseOperation:(token:string,id:string)=>request<{items:Purchase[];revision:string}>('/purchases/operations/'+encodeURIComponent(id),token),
  editPurchaseOperation:(token:string,id:string,input:EditPurchaseOperation)=>request<{items:Purchase[];revision:string}>('/purchases/operations/'+encodeURIComponent(id),token,'PATCH',input),
  deletePurchaseOperation:(token:string,id:string,revision:string)=>request<{success:boolean}>('/purchases/operations/'+encodeURIComponent(id),token,'DELETE',{revision}),
  updatePurchaseRating:(token:string,id:string,rating:number)=>request<Purchase>('/purchases/'+encodeURIComponent(id)+'/rating',token,'PATCH',{rating}),
  createPurchase:(token:string,input:NewPurchaseDto)=>request<Purchase>('/purchases',token,'POST',input),
  createPurchaseBatch:(token:string,input:NewPurchaseBatchDto)=>request<{customerId:string;operationId:string;items:Purchase[]}>('/purchases/batch',token,'POST',input),
  analytics:(token:string,id:string)=>request<CustomerAnalytics>('/customers/'+id+'/analytics',token),
  share:(token:string,id:string)=>request<CustomerShare>('/customers/'+id+'/share-summary',token),
};
