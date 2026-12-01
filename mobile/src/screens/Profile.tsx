import React,{useEffect,useRef,useState} from 'react';
import { Modal,ScrollView,TextInput,View,useWindowDimensions } from 'react-native';
import { api } from '../lib/api';
import { NotePicker } from '../components/NotePicker';
import { PurchaseRatingEditor } from '../components/PurchaseRatingEditor';
import { Customer,CustomerAnalytics,NoteStat,Purchase } from '../lib/types';
import { arDate,noteLabel } from '../lib/notes';
import { C,FONT } from '../theme/colors';
import { AText,Button,Card,Empty,ErrorText,Field,NoteTag,NoteArtwork,ScreenHeading,SectionHeading,Stars } from '../components/UI';

function TasteBars({rows}:{rows:NoteStat[]}){
  return <View style={{gap:15}}>
    {!rows.length?<Empty text="التحليلات ستظهر بعد تسجيل مشتريات العميل."/>:rows.slice(0,6).map(n=><View key={n.noteId} style={{flexDirection:'row-reverse',alignItems:'center',gap:8}}>
      <NoteArtwork id={n.noteId} size={34}/>
      <View style={{width:70}}><AText weight="bold" size={10}>{n.name}</AText></View>
      <View style={{flex:1,height:9,borderRadius:20,backgroundColor:'#F2E8E1',overflow:'hidden'}}><View style={{alignSelf:'flex-end',width: `${Math.min(100,n.avgRating/5*100)}%` as `${number}%`,height:'100%',borderRadius:20,backgroundColor:C.gold}}/></View>
      <AText color={C.goldDeep} size={10} weight="bold">{n.avgRating.toFixed(1)} ★</AText>
    </View>)}
  </View>;
}

export function ProfileScreen({token,id,onInsights,onShareText,onSharePdf,onBack,onNewPurchase,onRatingChanged,onDeleted,sharing}:{
 sharing:'pdf'|'text'|null;token:string;id:string;onInsights:()=>void;onShareText:()=>Promise<void>;onSharePdf:()=>Promise<void>;onBack:()=>void;onNewPurchase:()=>void;onRatingChanged:()=>Promise<void>;onDeleted:()=>void;
}){
  const [customer,setCustomer]=useState<Customer|null>(null);const [stats,setStats]=useState<CustomerAnalytics|null>(null);
  const [error,setError]=useState('');const [editing,setEditing]=useState(false);const [editNotes,setEditNotes]=useState<string[]>([]);
  const [saving,setSaving]=useState(false);
  const [editInfo,setEditInfo]=useState(false);const [infoSaving,setInfoSaving]=useState(false);const [deleting,setDeleting]=useState(false);
  const [deleteTarget,setDeleteTarget]=useState<{id:string;name:string;phone:string}|null>(null);
  const [deleteError,setDeleteError]=useState('');const deleteLock=useRef(false);
  const [editName,setEditName]=useState('');const [editPhone,setEditPhone]=useState('');const [editPrivateNote,setEditPrivateNote]=useState('');const [infoError,setInfoError]=useState('');const {width}=useWindowDimensions();const wide=Math.min(1350,width-(width>=820?276:38))>=900;
  useEffect(()=>{let active=true;setCustomer(null);setStats(null);setError('');Promise.all([api.customer(token,id),api.analytics(token,id)])
    .then(([c,a])=>{if(active){setCustomer(c);setStats(a);setEditNotes(c.favoriteNoteIds)}})
    .catch(e=>{if(active)setError(e instanceof Error?e.message:'تعذر تحميل الملف')});return()=>{active=false};},[token,id]);
  const saveFavorites=async()=>{setSaving(true);setError('');try{const updated=await api.updateFavorites(token,id,editNotes);setCustomer(updated);setStats(await api.analytics(token,id));setEditing(false)}catch(e){setError(e instanceof Error?e.message:'تعذر الحفظ')}finally{setSaving(false)}};
  const openEdit=()=>{if(!customer)return;setEditName(customer.name);setEditPhone(customer.phone);setEditPrivateNote(customer.privateNote||'');setInfoError('');setEditInfo(true)};
  const saveInfo=async()=>{
    if(infoSaving||deleting)return;
    setInfoSaving(true);setInfoError('');
    try{const updated=await api.updateCustomer(token,id,{name:editName.trim(),phone:editPhone,privateNote:editPrivateNote});setCustomer(updated);setEditInfo(false);await onRatingChanged()}
    catch(e){setInfoError(e instanceof Error?e.message:'تعذر تعديل العميل')}finally{setInfoSaving(false)}
  };
  const remove=()=>{
    if(!customer||deleteLock.current||infoSaving||saving||sharing!==null)return;
    setDeleteError('');
    setDeleteTarget({id:customer.id,name:customer.name,phone:customer.phone});
  };
  const cancelDelete=()=>{
    if(deleteLock.current)return;
    setDeleteTarget(null);setDeleteError('');
  };
  const confirmDelete=async()=>{
    if(!deleteTarget||deleteTarget.id!==id||deleteLock.current)return;
    deleteLock.current=true;setDeleting(true);setDeleteError('');
    try{
      await api.deleteCustomer(token,deleteTarget.id);
      setDeleteTarget(null);
      onDeleted();
    }catch(e){setDeleteError(e instanceof Error?e.message:'تعذر حذف العميل. حاول مجدداً.')}
    finally{deleteLock.current=false;setDeleting(false)}
  };
  const groups=Array.from((customer?.purchases||[]).reduce((map,p)=>{const key=p.operationId||p.id;const group=map.get(key)||[];group.push(p);map.set(key,group);return map},new Map<string,Purchase[]>()).entries());
  const ratingSaved=async(updated:Purchase)=>{
    setCustomer(prev=>prev?{...prev,purchases:prev.purchases?.map(p=>p.id===updated.id?{...p,rating:updated.rating}:p)}:prev);
    try{setStats(await api.analytics(token,id));await onRatingChanged()}catch(e){setError(e instanceof Error?e.message:'تم حفظ التقييم، تعذر تحديث التحليلات')}
  };
  return <View style={{gap:16}}>
    <View style={{flexDirection:'row-reverse',alignItems:'center',gap:12,flexWrap:'wrap'}}>
      <View style={{flex:1,minWidth:Math.min(240,Math.max(0,width-52))}}><ScreenHeading eyebrow="CLIENT / PROFILE" title="ملف العميل" description="سجل المشتريات وتفضيلات الذوق العطري لهذا الزبون." icon="♙"/></View>
      <Button title="＋ شراء جديد" onPress={onNewPurchase}/>
    </View>
    <ErrorText message={error}/>
    {!customer?<Card><Empty text="جاري تحميل ملف العميل..."/></Card>:<>
      <View style={{backgroundColor:'#3A2B27',padding:22,borderRadius:19,gap:18}}>
        <View style={{flexDirection:'row-reverse',alignItems:'center',gap:12}}>
          <View style={{width:57,height:57,borderRadius:17,backgroundColor:'#FFFFFF24',alignItems:'center',justifyContent:'center'}}><AText weight="extra" size={22} color={C.white}>{customer.name[0]}</AText></View>
          <View style={{flex:1,minWidth:0,gap:4}}><AText weight="extra" size={20} color={C.white}>{customer.name}</AText><AText size={11} color="#E1C6B6">+{customer.phone} · عميل منذ {arDate(customer.createdAt)}</AText></View>
        </View>
        <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:width<430?12:25}}>
          <View style={{gap:4,minWidth:95}}><AText color="#D7BEAF" size={10}>عمليات الشراء</AText><AText weight="extra" color={C.white} size={20}>{stats?.operationCount??stats?.purchaseCount??0}</AText></View>
          <View style={{gap:4,minWidth:80}}><AText color="#D7BEAF" size={10}>العطور</AText><AText weight="extra" color={C.white} size={20}>{stats?.purchaseCount??0}</AText></View>
          <View style={{gap:4,minWidth:105}}><AText color="#D7BEAF" size={10}>متوسط التقييم</AText><AText weight="extra" color={C.white} size={19}>{stats?.purchaseCount?stats.averageRating.toFixed(1)+' ★':'—'}</AText></View>
          <View style={{gap:4,minWidth:95}}><AText color="#D7BEAF" size={10}>الأكثر شراءً</AText><AText weight="bold" color={C.white} size={17}>{stats?.mostPurchased[0]?.name||'—'}</AText></View>
        </View>
      </View>
      <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:10}}>
        <Button title="تحليلات ذوق هذا العميل" variant="light" onPress={onInsights}/>
        <Button title="إرسال PDF" loading={sharing==='pdf'} disabled={sharing!==null} variant="light" onPress={()=>{setError('');void onSharePdf().catch(e=>setError(e instanceof Error?e.message:'تعذر إنشاء ملف PDF'))}}/>
        <Button title="إرسال نص" loading={sharing==='text'} disabled={sharing!==null} variant="outline" onPress={()=>{setError('');void onShareText().catch(e=>setError(e instanceof Error?e.message:'تعذر إرسال النص'))}}/>
        <Button title={editing?'إغلاق تعديل النوتات':'تعديل النوتات المفضلة'} variant="light" onPress={()=>{setEditing(!editing);setEditNotes(customer.favoriteNoteIds)}}/>
        <Button title="تعديل معلومات العميل" variant="outline" disabled={deleting} onPress={openEdit}/>
        <Button title="حذف العميل" variant="danger" loading={deleting} disabled={sharing!==null||infoSaving||saving} onPress={remove}/>
        <Button title="العودة للعملاء" variant="outline" onPress={onBack}/>
      </View>
      <Card style={{gap:7}}>
        <SectionHeading title="ملاحظة خاصة بالعميل" description="داخلية فقط، لا تظهر في رسائل واتساب أو PDF." icon="✎"/>
        <AText size={12}>{customer.privateNote||'لا توجد ملاحظة مسجلة'}</AText>
      </Card>
      <Modal visible={deleteTarget!==null&&deleteTarget.id===id} transparent animationType="fade" onRequestClose={cancelDelete} statusBarTranslucent>
        <View style={{flex:1,backgroundColor:'#302724B8',justifyContent:'center',alignItems:'center',padding:20}}>
          <View accessibilityViewIsModal style={{width:'100%',maxWidth:420,maxHeight:'90%',minHeight:0,backgroundColor:C.paper,borderRadius:24,borderColor:C.line,borderWidth:1,overflow:'hidden',elevation:10}}>
            <View style={{height:4,backgroundColor:C.error}}/>
            <ScrollView style={{flexShrink:1,minHeight:0}} bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:22,gap:16}}>
              <View style={{alignItems:'center',gap:6}}>
                <View style={{width:64,height:64,borderRadius:32,backgroundColor:'#F7E5E2',borderWidth:1,borderColor:'#EBD0CB',alignItems:'center',justifyContent:'center'}}>
                  <AText weight="extra" size={30} color={C.error} style={{textAlign:'center',lineHeight:42}}>!</AText>
                </View>
                <AText weight="extra" size={20} style={{textAlign:'center'}}>حذف العميل؟</AText>
                <AText color={C.muted} size={11} style={{textAlign:'center'}}>يرجى التأكد من بيانات العميل قبل المتابعة.</AText>
              </View>
              <View style={{flexDirection:'row-reverse',alignItems:'center',gap:12,padding:13,borderRadius:14,backgroundColor:C.background,borderWidth:1,borderColor:C.line}}>
                <View style={{width:44,height:44,borderRadius:13,backgroundColor:C.goldLight,alignItems:'center',justifyContent:'center'}}>
                  <AText weight="extra" size={20} color={C.goldDeep} style={{textAlign:'center'}}>{deleteTarget?.name[0]||'—'}</AText>
                </View>
                <View style={{flex:1,minWidth:0,gap:2}}>
                  <AText weight="bold" size={14}>{deleteTarget?.name}</AText>
                  <AText color={C.muted} size={11} style={{writingDirection:'ltr',textAlign:'right'}}>+{deleteTarget?.phone}</AText>
                </View>
              </View>
              <View style={{backgroundColor:'#FBEEEB',borderRadius:12,padding:12,borderWidth:1,borderColor:'#EBD0CB'}}>
                <AText size={11} color={C.error} style={{textAlign:'right',lineHeight:21}}>سيختفي العميل ومشترياته من القوائم والتحليلات النشطة، مع الاحتفاظ ببياناته في الأرشيف.</AText>
              </View>
              <ErrorText message={deleteError}/>
              <View style={{flexDirection:'row-reverse',gap:10}}>
                <Button title="تأكيد الحذف" variant="danger" loading={deleting} disabled={deleting} onPress={()=>void confirmDelete()} style={{flex:1,minHeight:48,paddingHorizontal:8}}/>
                <Button title="إلغاء" variant="outline" disabled={deleting} onPress={cancelDelete} style={{flex:1,minHeight:48,paddingHorizontal:8,backgroundColor:C.white,borderColor:C.line}}/>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal visible={editInfo} transparent animationType="fade" onRequestClose={()=>{if(!infoSaving)setEditInfo(false)}}>
        <View style={{flex:1,backgroundColor:'#0007',justifyContent:'center',alignItems:'center',padding:16}}>
          <View style={{width:'100%',maxWidth:500,maxHeight:'90%',backgroundColor:C.paper,borderRadius:18,padding:18}}>
            <ScrollView style={{flexShrink:1,minHeight:0}} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:12}}>
              <SectionHeading title="تعديل معلومات العميل" icon="✎"/>
              <Field label="اسم العميل" value={editName} onChangeText={setEditName}/>
              <Field label="رقم الهاتف مع مفتاح الدولة" value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad"/>
              <AText weight="bold" size={11}>ملاحظة خاصة</AText>
              <TextInput value={editPrivateNote} onChangeText={setEditPrivateNote} multiline maxLength={2000} style={{minHeight:100,borderColor:C.line,borderWidth:1,borderRadius:12,padding:12,fontFamily:FONT.regular,color:C.ink,textAlign:'right',writingDirection:'rtl',textAlignVertical:'top',backgroundColor:C.white}}/>
              <ErrorText message={infoError}/>
              <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:8}}><Button title="حفظ التعديلات" loading={infoSaving} onPress={()=>void saveInfo()}/><Button title="إلغاء" disabled={infoSaving} variant="outline" onPress={()=>setEditInfo(false)}/></View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      {editing?<Card style={{gap:13}}>
        <SectionHeading title="تعديل النوتات المفضلة" description="اختيارات يحددها العميل بنفسه، وهي منفصلة عن نوتات مشترياته" icon="♡"/>
        <NotePicker label="اختيار النوتات المفضلة" selected={editNotes} onChange={setEditNotes} disabled={saving}/>
        <View style={{flexDirection:'row-reverse',gap:8}}><Button title="حفظ التفضيلات" loading={saving} onPress={saveFavorites}/><Button title="إلغاء" variant="outline" onPress={()=>setEditing(false)}/></View>
      </Card>:null}
      <View style={{flexDirection:wide?'row-reverse':'column',gap:15,alignItems:'stretch'}}>
        <Card style={{flex:wide?1.25:undefined,minWidth:0}}>
          <SectionHeading title="مشتريات الزبون" icon="▤" description="تاريخ العطر والنوتات الموجودة فيه وتقييم العملية"/>
          {!customer.purchases?.length?<Empty text="لم يسجل هذا العميل أي شراء بعد"/>:groups.map(([operationId,items])=><View key={operationId} style={{gap:8,marginBottom:12,borderBottomWidth:1,borderColor:C.line,paddingBottom:8}}><AText weight="bold" size={12} color={C.goldDeep}>عملية شراء · {arDate(items[0]!.purchasedAt)} · {items.length} عطر</AText>{items.map(p=><View key={p.id} style={{borderWidth:1,borderColor:'#EDE2DA',borderRadius:12,padding:13,marginBottom:10,backgroundColor:'#FFFDFC',gap:9}}>
            <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><AText weight="bold" size={13}>{p.perfumeName}</AText><Stars rating={p.rating} size={14}/></View>
            <PurchaseRatingEditor token={token} purchase={p} onSaved={ratingSaved}/>
            <AText size={10} color={C.muted}>{arDate(p.purchasedAt)} · النوتة الرئيسية: {noteLabel(p.primaryNoteId)}</AText>
            <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:6}}>{p.noteIds.map(noteId=><NoteTag key={noteId} id={noteId}/>)}</View>
          </View>)}</View>)}
        </Card>
        <Card style={{flex:wide?1:undefined,minWidth:0,gap:11}}>
          <SectionHeading title="بصمة الذوق العطري" icon="✿" description="متوسط تقييم النجوم لكل نوتة في مشتريات هذا العميل"/>
          <TasteBars rows={stats?.mostLiked||[]}/>
          <View style={{height:1,backgroundColor:C.line,marginVertical:8}}/>
          <SectionHeading title="النوتات المفضلة" icon="♡" description="اختيارات الزبون المباشرة"/>
          <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:7}}>{customer.favoriteNoteIds.length?customer.favoriteNoteIds.map(n=><NoteTag key={n} id={n}/>):<AText color={C.muted} size={10}>لم يحدد نوتات مفضلة بعد</AText>}</View>
          <View style={{height:1,backgroundColor:C.line,marginVertical:8}}/>
          <AText color={C.muted} size={11}>الأكثر شراءً: {stats?.mostPurchased[0]?.name||'—'}{stats?.mostPurchased[0]?` (${stats.mostPurchased[0].count} مرات)`:''}</AText>
        </Card>
      </View>
    </>}
  </View>;
}
