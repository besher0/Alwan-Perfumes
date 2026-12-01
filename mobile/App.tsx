import React,{useCallback,useEffect,useRef,useState} from 'react';
import { ActivityIndicator,Alert,Linking,Modal,Platform,View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { WebShareDialog,WebShareData } from './src/components/WebShareDialog';
import { downloadPdf } from './src/lib/webPdfShare';
import { buildSummaryPdfHtml } from './src/lib/pdfReport';
import { normalizeWhatsAppPhone } from './src/lib/whatsapp';
import { useFonts,Almarai_400Regular,Almarai_700Bold,Almarai_800ExtraBold } from '@expo-google-fonts/almarai';
import { AuthProvider,useAuth } from './src/contexts/AuthContext';
import { Layout } from './src/components/Layout';
import { AppViewport } from './src/components/AppViewport';
import { BackgroundMusic } from './src/components/BackgroundMusic';
import { Button,ErrorText,AText,Card } from './src/components/UI';
import { DashboardScreen } from './src/screens/Dashboard';
import { CustomersScreen } from './src/screens/Customers';
import { PurchasesScreen } from './src/screens/Purchases';
import { NewPurchaseScreen } from './src/screens/NewPurchase';
import { ProfileScreen } from './src/screens/Profile';
import { InsightsScreen } from './src/screens/Insights';
import { WhatsAppScreen } from './src/screens/WhatsApp';
import { makePdfBase64 } from './src/lib/pdfUpload';
import { LoginScreen } from './src/screens/Login';
import { api,ApiError } from './src/lib/api';
import { Customer,CustomerResolution,DashboardData,NewPurchaseBatchDto,Page } from './src/lib/types';
import { C } from './src/theme/colors';


function Workspace(){
 const {token,ready,logout}=useAuth();const [page,setPage]=useState<Page>('dashboard');
 const [currentId,setCurrentId]=useState('');const [customers,setCustomers]=useState<Customer[]>([]);
 const [dashboard,setDashboard]=useState<DashboardData|null>(null);
 const [error,setError]=useState('');const [loading,setLoading]=useState(false);
 const [webShare,setWebShare]=useState<WebShareData|null>(null);
 const [shareNotice,setShareNotice]=useState('');
 const [manualCustomer,setManualCustomer]=useState('');
 const [shareError,setShareError]=useState('');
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
 useEffect(()=>{if(!token){setWebShare(null);setShareNotice('');setManualCustomer('')}},[token]);
 useEffect(()=>{setShareNotice('');setManualCustomer('');setShareError('')},[page,currentId]);
 if(!ready)return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:C.background}}><ActivityIndicator color={C.gold}/></View>;
 if(!token)return <LoginScreen/>;
 const openCustomer=(id:string)=>{setCurrentId(id);setPage('profile')};
 const openInsights=(id:string)=>{setCurrentId(id);setPage('insights')};
 const addCustomer=async(name:string,phone:string,favorites:string[],privateNote:string,resolution?:CustomerResolution)=>{
   const input={name,phone,favoriteNoteIds:favorites,privateNote};
   const newC=resolution?await api.resolveCustomer(token,{...input,...resolution}):await api.createCustomer(token,input);
   await refresh();setCurrentId(newC.id);setPage('profile');
 };
 const savePurchase=async(dto:NewPurchaseBatchDto)=>{
  const p=await api.createPurchaseBatch(token,dto);await refresh();openCustomer(p.customerId);
 };
 const withShare=async(kind:'pdf'|'text',action:()=>Promise<void>)=>{
  if(shareLock.current)return;
  shareLock.current=true;setSharing(kind);
  try{await action()}finally{shareLock.current=false;setSharing(null)}
 };
 const shareText=(customerId:string)=>withShare('text',async()=>{
  const share=await api.share(token,customerId);
  const url='https://wa.me/'+normalizeWhatsAppPhone(share.phone)+'?text='+encodeURIComponent(share.message);
  if(Platform.OS==='web'){setWebShare({kind:'text',phone:normalizeWhatsAppPhone(share.phone),url});return;}
  await Linking.openURL(url);
 });
 const manualPdf=(customerId:string)=>withShare('pdf',async()=>{
  setShareError('');
  const share=await api.share(token,customerId);
  const html=await buildSummaryPdfHtml(share);
  if(Platform.OS==='web'){
   await downloadPdf(html);
   setShareNotice('تم تجهيز وتنزيل PDF. يمكنك إرفاقه يدوياً في واتساب.');
   setManualCustomer('');
   return;
  }
  if(!await Sharing.isAvailableAsync())throw new Error('المشاركة غير متاحة على هذا الجهاز.');
  const file=await Print.printToFileAsync({html});
  await Sharing.shareAsync(file.uri,{mimeType:'application/pdf',dialogTitle:'مشاركة تقرير علوان',UTI:'com.adobe.pdf'});
  setManualCustomer('');
 });
 const sharePdf=(customerId:string)=>withShare('pdf',async()=>{
  setShareNotice('');setManualCustomer('');setShareError('');
  let status;
  try{status=await api.whatsappStatus(token)}catch(e){setManualCustomer(customerId);setShareError(e instanceof Error?e.message:'تعذر الاتصال بخدمة واتساب.');return;}
  if(status.state!=='ready'){setManualCustomer(customerId);setShareError(status.state==='qr'?'يجب ربط حساب واتساب أولاً.':status.state==='starting'||status.state==='authenticated'?'واتساب قيد التشغيل، حاول بعد ظهور حالة متصل.':'واتساب غير متصل. تحقق من صفحة الربط.');return;}
  const share=await api.share(token,customerId);
  const html=await buildSummaryPdfHtml(share);
  const pdf=await makePdfBase64(html);
  await api.sendWhatsAppPdf(token,customerId,pdf);
  setShareNotice('تم إرسال التقرير إلى واتساب. تحقق من المحادثة إذا أردت تأكيد وصوله للعميل.');
 });
 const savePurchaseAndShare=async(dto:NewPurchaseBatchDto)=>{
  const p=await api.createPurchaseBatch(token,dto);await refresh();openCustomer(p.customerId);
  try{await shareText(p.customerId)}catch(e){const message='انحفظت عملية الشراء، لكن تعذر فتح المشاركة: '+(e instanceof Error?e.message:'');if(Platform.OS==='web')setError(message);else Alert.alert('تم حفظ العملية',message)}
 };
 return <Layout page={page} onChange={setPage} onLogout={()=>{void logout()}} refreshing={loading} onRefresh={refresh}>
  <BackgroundMusic/>
  {Platform.OS==='web'&&webShare?<WebShareDialog data={webShare} onClose={()=>setWebShare(null)}/>:null}
  <StatusBar style="dark"/>
  {shareNotice?<Card><AText color="#176B46" weight="bold">{shareNotice}</AText></Card>:null}
  {manualCustomer?<Modal visible transparent animationType="none" onRequestClose={()=>{if(!sharing)setManualCustomer('')}}>
   <View style={{flex:1,backgroundColor:'#302724B8',justifyContent:'center',alignItems:'center',padding:16}}>
    <Card style={{width:'100%',maxWidth:420,gap:12}}>
     <AText weight="extra" size={17}>تعذر الإرسال المباشر</AText><ErrorText message={shareError}/>
     <Button title="ربط واتساب" disabled={sharing!==null} onPress={()=>{setManualCustomer('');setPage('whatsapp')}}/>
     <Button title={Platform.OS==='web'?'تنزيل PDF فقط':'مشاركة PDF يدوياً'} loading={sharing==='pdf'} disabled={sharing!==null} variant="outline" onPress={()=>{const id=manualCustomer;void manualPdf(id).catch(e=>setShareError(e instanceof Error?e.message:'تعذر مشاركة الملف'))}}/>
     <Button title="إلغاء" disabled={sharing!==null} variant="outline" onPress={()=>setManualCustomer('')}/>
    </Card>
   </View>
  </Modal>:null}
  {page==='whatsapp'?<WhatsAppScreen token={token}/>:null}
  {error?<View style={{marginBottom:13,gap:7}}><ErrorText message={error}/><Button title="إعادة المحاولة" onPress={()=>{void refresh()}} variant="outline"/></View>:null}
  {page==='dashboard'?<DashboardScreen data={dashboard} customers={customers} onAdd={()=>setPage('newPurchase')} onCustomer={openCustomer} onPurchases={()=>setPage('purchases')} onInsights={openInsights}/>:null}
  {page==='customers'?<CustomersScreen token={token} onAdd={addCustomer} onOpen={openCustomer}/>:null}
  {page==='purchases'?<PurchasesScreen onRatingChanged={refresh} token={token} onAdd={()=>setPage('newPurchase')} onCustomer={openCustomer}/>:null}
  {page==='newPurchase'?<NewPurchaseScreen token={token} initialCustomerId={currentId} onCreateCustomer={()=>setPage('customers')} onSave={savePurchase} onSaveAndShare={savePurchaseAndShare}/>:null}
  {page==='profile'&&currentId?<ProfileScreen onDeleted={()=>{setCurrentId('');setPage('customers');void refresh()}} sharing={sharing} onRatingChanged={refresh} token={token} id={currentId} onBack={()=>setPage('customers')} onNewPurchase={()=>setPage('newPurchase')} onInsights={()=>openInsights(currentId)} onShareText={()=>shareText(currentId)} onSharePdf={()=>sharePdf(currentId)}/>:null}
  {page==='insights'?<InsightsScreen sharing={sharing} token={token} initialCustomerId={currentId} onSelectCustomer={setCurrentId} onShareText={shareText} onSharePdf={sharePdf}/>:null}
 </Layout>;
}

export default function App(){
 const [fontsLoaded]=useFonts({Almarai_400Regular,Almarai_700Bold,Almarai_800ExtraBold});
 if(!fontsLoaded)return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:C.background}}><ActivityIndicator color={C.gold}/></View>;
 return <AppViewport><SafeAreaProvider style={{flex:1,minHeight:0,width:'100%'}}><AuthProvider><Workspace/></AuthProvider></SafeAreaProvider></AppViewport>;
}
