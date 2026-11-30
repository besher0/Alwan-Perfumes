import React,{useCallback,useEffect,useRef,useState} from 'react';
import { ActivityIndicator,Alert,Linking,View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useFonts,Almarai_400Regular,Almarai_700Bold,Almarai_800ExtraBold } from '@expo-google-fonts/almarai';
import { AuthProvider,useAuth } from './src/contexts/AuthContext';
import { Layout } from './src/components/Layout';
import { BackgroundMusic } from './src/components/BackgroundMusic';
import { Button,ErrorText } from './src/components/UI';
import { DashboardScreen } from './src/screens/Dashboard';
import { CustomersScreen } from './src/screens/Customers';
import { PurchasesScreen } from './src/screens/Purchases';
import { NewPurchaseScreen } from './src/screens/NewPurchase';
import { ProfileScreen } from './src/screens/Profile';
import { InsightsScreen } from './src/screens/Insights';
import { LoginScreen } from './src/screens/Login';
import { api,ApiError } from './src/lib/api';
import { Customer,DashboardData,NewPurchaseDto,Page } from './src/lib/types';
import { C } from './src/theme/colors';

const escapeHtml=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');

function Workspace(){
 const {token,ready,logout}=useAuth();const [page,setPage]=useState<Page>('dashboard');
 const [currentId,setCurrentId]=useState('');const [customers,setCustomers]=useState<Customer[]>([]);
 const [dashboard,setDashboard]=useState<DashboardData|null>(null);
 const [error,setError]=useState('');const [loading,setLoading]=useState(false);
 const shareLock=useRef(false);const [sharing,setSharing]=useState<'pdf'|'text'|null>(null);
 const refresh=useCallback(async()=>{
   if(!token)return;
   setLoading(true);setError('');
   try{
    const [customerPage,data]=await Promise.all([api.customers(token,'',1,1),api.dashboard(token)]);
    setCustomers(customerPage.items);setDashboard(data);
   }catch(e){
    if(e instanceof ApiError&&e.status===401){void logout();return;}
    setError(e instanceof Error?e.message:'تعذر تحميل البيانات');
   }finally{setLoading(false)}
 },[token,logout]);
 useEffect(()=>{void refresh()},[refresh]);
 if(!ready)return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:C.background}}><ActivityIndicator color={C.gold}/></View>;
 if(!token)return <LoginScreen/>;
 const openCustomer=(id:string)=>{setCurrentId(id);setPage('profile')};
 const openInsights=(id:string)=>{setCurrentId(id);setPage('insights')};
 const addCustomer=async(name:string,phone:string,favorites:string[])=>{
   const newC=await api.createCustomer(token,{name,phone,favoriteNoteIds:favorites});
   await refresh();setCurrentId(newC.id);setPage('profile');
 };
 const savePurchase=async(dto:NewPurchaseDto)=>{
  const p=await api.createPurchase(token,dto);await refresh();openCustomer(p.customerId);
 };
 const withShare=async(kind:'pdf'|'text',action:()=>Promise<void>)=>{
  if(shareLock.current)return;
  shareLock.current=true;setSharing(kind);
  try{await action()}finally{shareLock.current=false;setSharing(null)}
 };
 const shareText=(customerId:string)=>withShare('text',async()=>{
  const share=await api.share(token,customerId);
  const url='https://wa.me/'+share.phone+'?text='+encodeURIComponent(share.message);
  await Linking.openURL(url);
 });
 const sharePdf=(customerId:string)=>withShare('pdf',async()=>{
  const available=await Sharing.isAvailableAsync();
  if(!available)throw new Error('مشاركة ملفات PDF غير متاحة على هذا الجهاز');
  const share=await api.share(token,customerId);
  const lines=escapeHtml(share.message).replace(/\r?\n/g,'<br/>');
  const html='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"/><style>'+
    '@page{size:A4;margin:22mm}body{font-family:Arial,sans-serif;direction:rtl;text-align:right;color:#392a25;line-height:2;background:#fff}'+
    '.brand{font-size:25px;font-weight:bold;color:#8b674b;border-bottom:2px solid #d8c0a5;padding-bottom:12px;margin-bottom:20px}'+
    '.content{font-size:14px;white-space:normal;line-height:2.1}'+
    '</style></head><body><div class="brand">علوان للعطور</div><div class="content">'+lines+'</div></body></html>';
  const file=await Print.printToFileAsync({html});
  try{
    await Sharing.shareAsync(file.uri,{mimeType:'application/pdf',dialogTitle:'إرسال ملخص مشتريات العميل',UTI:'com.adobe.pdf'});
  }catch(e){
    const message=e instanceof Error?e.message:String(e);
    if(message.includes('Another share request is being processed')){
      throw new Error('هناك نافذة مشاركة سابقة لم تُغلق بعد. أغلقها ثم حاول مجدداً. إذا استمرت المشكلة، أغلق التطبيق بالكامل وافتحه من جديد.');
    }
    throw new Error('تعذر مشاركة ملف PDF: '+message);
  }
 });
 const savePurchaseAndShare=async(dto:NewPurchaseDto)=>{
  const p=await api.createPurchase(token,dto);await refresh();openCustomer(p.customerId);
  try{await shareText(p.customerId)}catch(e){Alert.alert('تم حفظ العملية','انحفظت عملية الشراء، لكن تعذر فتح المشاركة: '+(e instanceof Error?e.message:''))}
 };
 return <Layout page={page} onChange={setPage} onLogout={()=>{void logout()}} refreshing={loading} onRefresh={refresh}>
  <BackgroundMusic/>
  <StatusBar style="dark"/>
  {error?<View style={{marginBottom:13,gap:7}}><ErrorText message={error}/><Button title="إعادة المحاولة" onPress={()=>{void refresh()}} variant="outline"/></View>:null}
  {page==='dashboard'?<DashboardScreen data={dashboard} customers={customers} onAdd={()=>setPage('newPurchase')} onCustomer={openCustomer} onPurchases={()=>setPage('purchases')} onInsights={openInsights}/>:null}
  {page==='customers'?<CustomersScreen token={token} onAdd={addCustomer} onOpen={openCustomer}/>:null}
  {page==='purchases'?<PurchasesScreen onRatingChanged={refresh} token={token} onAdd={()=>setPage('newPurchase')} onCustomer={openCustomer}/>:null}
  {page==='newPurchase'?<NewPurchaseScreen token={token} initialCustomerId={currentId} onCreateCustomer={()=>setPage('customers')} onSave={savePurchase} onSaveAndShare={savePurchaseAndShare}/>:null}
  {page==='profile'&&currentId?<ProfileScreen sharing={sharing} onRatingChanged={refresh} token={token} id={currentId} onBack={()=>setPage('customers')} onNewPurchase={()=>setPage('newPurchase')} onInsights={()=>openInsights(currentId)} onShareText={()=>shareText(currentId)} onSharePdf={()=>sharePdf(currentId)}/>:null}
  {page==='insights'?<InsightsScreen sharing={sharing} token={token} initialCustomerId={currentId} onSelectCustomer={setCurrentId} onShareText={shareText} onSharePdf={sharePdf}/>:null}
 </Layout>;
}

export default function App(){
 const [fontsLoaded]=useFonts({Almarai_400Regular,Almarai_700Bold,Almarai_800ExtraBold});
 if(!fontsLoaded)return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:C.background}}><ActivityIndicator color={C.gold}/></View>;
 return <AuthProvider><Workspace/></AuthProvider>;
}
