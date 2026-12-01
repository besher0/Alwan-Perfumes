import React,{useEffect,useRef,useState} from 'react';
import { Modal,Pressable,ScrollView,TextInput,View,useWindowDimensions } from 'react-native';
import { api,archivedCustomerError } from '../lib/api';
import { NotePicker } from '../components/NotePicker';
import { AText,Button,Card,Empty,ErrorText,Field,NoteTag,ScreenHeading,SectionHeading } from '../components/UI';
import { C,FONT } from '../theme/colors';
import { ArchivedCustomer,Customer,CustomerResolution,PageResult } from '../lib/types';

const PAGE_SIZE=12;
const EMPTY:PageResult<Customer>={items:[],total:0,page:1,pageSize:PAGE_SIZE,totalPages:0};

export function CustomersScreen({token,onAdd,onOpen}:{
  token:string;onAdd:(name:string,phone:string,favoriteNoteIds:string[],privateNote:string,resolution?:CustomerResolution)=>Promise<void>;onOpen:(id:string)=>void;
}){
  const [search,setSearch]=useState('');const [page,setPage]=useState(1);
  const [result,setResult]=useState<PageResult<Customer>>(EMPTY);const [loading,setLoading]=useState(true);const [listError,setListError]=useState('');
  const [adding,setAdding]=useState(false);const [name,setName]=useState('');const [phone,setPhone]=useState('');const [favorites,setFavorites]=useState<string[]>([]);const [privateNote,setPrivateNote]=useState('');
  const [error,setError]=useState('');const [saving,setSaving]=useState(false);const {width}=useWindowDimensions();
  const [archived,setArchived]=useState<ArchivedCustomer|null>(null);
  const [confirmReplace,setConfirmReplace]=useState(false);
  const [resolutionError,setResolutionError]=useState('');
  const lock=useRef(false);
  const [gridWidth,setGridWidth]=useState(0);const available=gridWidth||Math.min(1350,Math.max(0,width-(width>=820?276:width<430?26:38)));const columns=available>=1050?3:available>=650?2:1;const gap=13;

  useEffect(()=>{
    let active=true;
    const timer=setTimeout(()=>{
      setLoading(true);setListError('');
      api.customers(token,search,page,PAGE_SIZE).then(data=>{if(active)setResult(data)})
        .catch(e=>{if(active)setListError(e instanceof Error?e.message:'تعذر تحميل العملاء')})
        .finally(()=>{if(active)setLoading(false)});
    },220);
    return()=>{active=false;clearTimeout(timer)};
  },[token,search,page]);

  const submit=async()=>{
    if(lock.current)return;
    setError('');
    if(name.trim().length<2){setError('اسم العميل مطلوب');return}
    if(phone.replace(/\D/g,'').length<8){setError('رقم الهاتف غير صالح');return}
    lock.current=true;setSaving(true);
    try{await onAdd(name,phone,favorites,privateNote);setName('');setPhone('');setPrivateNote('');setFavorites([]);setAdding(false)}
    catch(e){const previous=archivedCustomerError(e);if(previous){setArchived(previous);setConfirmReplace(false);setResolutionError('')}else setError(e instanceof Error?e.message:'تعذر الحفظ')}
    finally{lock.current=false;setSaving(false)}
  };
  const closeResolution=()=>{if(lock.current)return;setArchived(null);setConfirmReplace(false);setResolutionError('')};
  const resolve=async(action:'restore'|'replace')=>{
    if(!archived||lock.current)return;
    lock.current=true;setSaving(true);setResolutionError('');
    try{
      await onAdd(name,phone,favorites,privateNote,{archivedId:archived.id,deletedAt:archived.deletedAt,action});
      setArchived(null);setConfirmReplace(false);setName('');setPhone('');setPrivateNote('');setFavorites([]);setAdding(false);
    }catch(e){setResolutionError(e instanceof Error?e.message:'تعذر تنفيذ الإجراء')}
    finally{lock.current=false;setSaving(false)}
  };
  const pageCount=Math.max(1,result.totalPages);
  return <View style={{gap:17}}>
    <View style={{flexDirection:'row-reverse',alignItems:'center',flexWrap:'wrap',gap:13}}>
      <View style={{flex:1,minWidth:Math.min(245,Math.max(0,width-52))}}><ScreenHeading eyebrow="CLIENTELLE / MEMBERS" title="العملاء" description="سجل لكل عميل مع مشترياته وتحليلات نوتاته العطرية." icon="♙"/></View>
      <Button title={adding?'إغلاق النموذج':'＋ عميل جديد'} onPress={()=>{setAdding(!adding);setError('')}}/>
    </View>
    <Modal visible={archived!==null} transparent animationType="fade" onRequestClose={closeResolution}>
      <View style={{flex:1,backgroundColor:'#302724B8',justifyContent:'center',alignItems:'center',padding:16}}>
        <View accessibilityViewIsModal style={{width:'100%',maxWidth:500,maxHeight:'90%',minHeight:0,backgroundColor:C.paper,borderRadius:24,borderColor:C.line,borderWidth:1,overflow:'hidden'}}>
          <View style={{height:4,backgroundColor:confirmReplace?C.error:C.goldDeep}}/>
          <ScrollView style={{flexShrink:1,minHeight:0}} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:20,gap:14}}>
            <SectionHeading title={confirmReplace?'تأكيد الحذف النهائي':'هذا الرقم مرتبط بعميل محذوف'} icon={confirmReplace?'!':'♙'}/>
            <View style={{backgroundColor:C.background,borderRadius:12,padding:12,borderWidth:1,borderColor:C.line,gap:4}}>
              <AText weight="bold" size={14}>{archived?.name}</AText>
              <AText color={C.muted} size={11}>+{archived?.phone} · {archived?.purchaseCount??0} عطر مسجل</AText>
            </View>
            {confirmReplace?<><View style={{backgroundColor:'#FBEEEB',borderRadius:12,padding:12,borderWidth:1,borderColor:'#EBD0CB'}}><AText color={C.error} size={12}>سيتم حذف العميل السابق ومشترياته وتقييماته وتفضيلاته وملاحظاته نهائيًا، ثم إنشاء عميل جديد ببيانات النموذج الحالي. لا يمكن التراجع عن هذا الإجراء.</AText></View>
              <ErrorText message={resolutionError}/>
              <Button title="تأكيد الحذف وإنشاء عميل جديد" variant="danger" loading={saving} onPress={()=>void resolve('replace')}/>
              <Button title="رجوع" variant="outline" disabled={saving} onPress={()=>{setConfirmReplace(false);setResolutionError('')}}/>
            </>:<>
              <AText color={C.muted} size={12}>اختر الإجراء المناسب لهذا الرقم.</AText>
              <View style={{gap:7,padding:12,borderRadius:12,borderWidth:1,borderColor:C.line,backgroundColor:C.background}}>
                <AText size={11}>استرجاع الملف السابق بكل مشترياته وتحليلاته وتفضيلاته وبياناته دون تغيير.</AText>
                <Button title="استعادة العميل السابق" loading={saving} onPress={()=>void resolve('restore')}/>
              </View>
              <View style={{gap:7,padding:12,borderRadius:12,borderWidth:1,borderColor:'#EBD0CB',backgroundColor:'#FBEEEB'}}>
                <AText color={C.error} size={11}>حذف جميع بيانات العميل السابق والبدء بملف جديد بنفس الرقم.</AText>
                <Button title="حذف القديم وإنشاء عميل جديد" variant="danger" disabled={saving} onPress={()=>{setConfirmReplace(true);setResolutionError('')}}/>
              </View>
              <ErrorText message={resolutionError}/>
              <Button title="إلغاء والعودة" variant="outline" disabled={saving} onPress={closeResolution}/>
            </>}
          </ScrollView>
        </View>
      </View>
    </Modal>
    {adding?<Card style={{gap:15}}>
      <SectionHeading title="تسجيل عميل جديد" description="يُستخدم رقم الهاتف لتعريف ملف العميل" icon="♙"/>
      <View style={{flexDirection:available>=610?'row-reverse':'column',gap:12}}>
        <Field label="اسم العميل *" value={name} onChangeText={setName} placeholder="الاسم الكامل" style={{flexGrow:1,flexShrink:1}} />
        <Field label="رقم الهاتف مع مفتاح الدولة *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+963 9xx xxx xxx" style={{flexGrow:1,flexShrink:1}}/>
      </View>
      <AText weight="bold" size={11}>ملاحظة خاصة (لا تُرسل للعميل)</AText>
      <TextInput multiline maxLength={2000} value={privateNote} onChangeText={setPrivateNote} placeholder="ملاحظة داخلية اختيارية" placeholderTextColor={C.muted} style={{minHeight:82,borderWidth:1,borderColor:C.line,borderRadius:12,padding:12,backgroundColor:C.white,fontFamily:FONT.regular,textAlign:'right',writingDirection:'rtl',textAlignVertical:'top',color:C.ink}}/>
      <SectionHeading title="النوتات المفضلة لدى الزبون" description="اختياري، ويمكن تعديله لاحقًا" icon="♡"/>
      <NotePicker label="اختيار النوتات المفضلة" selected={favorites} onChange={setFavorites} disabled={saving}/>
      <ErrorText message={error}/>
      <Button title="حفظ العميل" loading={saving} onPress={submit} style={{alignSelf:'flex-start'}}/>
    </Card>:null}
    <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
      <TextInput value={search} onChangeText={value=>{setSearch(value);setPage(1)}} placeholder="بحث بالاسم أو رقم الهاتف..." placeholderTextColor={C.muted}
        returnKeyType="search" style={{minHeight:46,flexGrow:1,minWidth:0,width:available<500?'100%':undefined,maxWidth:490,backgroundColor:'#FFFDFC',borderWidth:1,borderColor:C.line,borderRadius:11,paddingHorizontal:14,fontFamily:FONT.regular,textAlign:'right',writingDirection:'rtl',color:C.ink,fontSize:12}}/>
      <AText size={10} color={C.muted}>{result.total} عميل</AText>
    </View>
    <ErrorText message={listError}/>
    {loading?<Card><Empty text="جاري تحميل العملاء..."/></Card>:!result.items.length?<Card><Empty text={search.trim()?'لا يوجد عملاء مطابقون للبحث':'لا يوجد عملاء مسجلون بعد'}/></Card>:<View onLayout={e=>{const next=Math.floor(e.nativeEvent.layout.width);if(next>0&&next!==gridWidth)setGridWidth(next)}} style={{width:'100%',minWidth:0,flexDirection:'row-reverse',flexWrap:'wrap',gap}}>
      {result.items.map(c=><Pressable key={c.id} onPress={()=>onOpen(c.id)} style={{width:columns===1?'100%':Math.floor((available-gap*(columns-1))/columns),minWidth:0}}>
        <Card style={{gap:13,minHeight:195,padding:17}}>
          <View style={{flexDirection:'row-reverse',alignItems:'center',gap:11}}>
            <View style={{width:50,height:50,borderRadius:15,backgroundColor:'#EDDFD1',alignItems:'center',justifyContent:'center'}}><AText size={18} color="#7A5036" weight="bold">{c.name[0]}</AText></View>
            <View style={{flex:1,gap:4}}><AText weight="bold" size={13}>{c.name}</AText><AText color={C.muted} size={10}>{'+'+c.phone}</AText></View>
          </View>
          <View style={{flexDirection:'row-reverse',borderTopWidth:1,borderBottomWidth:1,borderColor:C.line,paddingVertical:10,gap:8}}>
            <View style={{flex:1,gap:4}}><AText color={C.muted} size={9}>عمليات الشراء</AText><AText weight="bold" size={13}>{c.operationCount??c.purchaseCount??0}</AText></View>
            <View style={{flex:1,gap:4}}><AText color={C.muted} size={9}>متوسط التقييم</AText><AText weight="bold" size={12}>{c.purchaseCount&&typeof c.averageRating==='number'?c.averageRating.toFixed(1)+' ★':'—'}</AText></View>
            <View style={{flex:1,gap:4}}><AText color={C.muted} size={9}>العطور</AText><AText weight="bold" size={12}>{c.purchaseCount||0}</AText></View>
          </View>
          <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:6}}>{c.favoriteNoteIds.slice(0,3).map(id=><NoteTag key={id} id={id}/>)}</View>
          <AText color={C.gold} weight="bold" size={10}>عرض الملف الشخصي  ←</AText>
        </Card>
      </Pressable>)}
    </View>}
    {result.totalPages>1?<View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}>
      <Button title="السابق" variant="light" disabled={page<=1||loading} onPress={()=>setPage(value=>Math.max(1,value-1))}/>
      <AText size={10} color={C.muted}>صفحة {page} من {pageCount} · {result.total} عميل</AText>
      <Button title="التالي" variant="light" disabled={page>=pageCount||loading} onPress={()=>setPage(value=>Math.min(pageCount,value+1))}/>
    </View>:null}
  </View>;
}
