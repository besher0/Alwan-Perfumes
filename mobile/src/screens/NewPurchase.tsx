import React,{useEffect,useRef,useState} from 'react';
import {Pressable,View,useWindowDimensions} from 'react-native';
import {AText,Button,Card,ErrorText,Field,ScreenHeading,SectionHeading,Stars} from '../components/UI';
import {NotePicker} from '../components/NotePicker';
import {api} from '../lib/api';
import {today} from '../lib/notes';
import {C} from '../theme/colors';
import {Customer,NewPurchaseBatchDto,PurchaseItemInput} from '../lib/types';

type Props={token:string;initialCustomerId:string;onCreateCustomer:()=>void;onSave:(value:NewPurchaseBatchDto)=>Promise<void>;onSaveAndShare:(value:NewPurchaseBatchDto)=>Promise<void>};
type Draft=PurchaseItemInput&{key:number};
const blank=(key:number):Draft=>({key,perfumeName:'',rating:5,noteIds:[],primaryNoteId:''});
const newOperationId=()=> 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.floor(Math.random()*16);return (c==='x'?r:(r&3)|8).toString(16)});
export function NewPurchaseScreen({token,initialCustomerId,onCreateCustomer,onSave,onSaveAndShare}:Props){
  const {width}=useWindowDimensions();
  const [search,setSearch]=useState('');const [results,setResults]=useState<Customer[]>([]);
  const [selected,setSelected]=useState<Customer|null>(null);const [searching,setSearching]=useState(false);const [searchError,setSearchError]=useState('');
  const [date,setDate]=useState(today());const [items,setItems]=useState<Draft[]>([blank(1)]);const nextKey=useRef(2);
  const [favorites,setFavorites]=useState<string[]>([]);const [favoritesDirty,setFavoritesDirty]=useState(false);
  const [error,setError]=useState('');const [saving,setSaving]=useState<'save'|'share'|null>(null);const lock=useRef(false);
  const retry=useRef<{signature:string;id:string}|null>(null);
  useEffect(()=>{if(!initialCustomerId)return;let active=true;api.customer(token,initialCustomerId).then(c=>{if(active)setSelected(c)}).catch(e=>{if(active)setSearchError(e instanceof Error?e.message:'تعذر تحميل العميل')});return()=>{active=false}},[token,initialCustomerId]);
  useEffect(()=>{const q=search.trim();if(q.length<2){setResults([]);setSearching(false);setSearchError('');return}let active=true;const timer=setTimeout(()=>{setSearching(true);setSearchError('');api.customers(token,q,1,8).then(r=>{if(active)setResults(r.items)}).catch(e=>{if(active)setSearchError(e instanceof Error?e.message:'تعذر البحث')}).finally(()=>{if(active)setSearching(false)})},250);return()=>{active=false;clearTimeout(timer)}},[token,search]);
  useEffect(()=>{setFavorites(selected?.favoriteNoteIds||[]);setFavoritesDirty(false)},[selected?.id]);
  const patch=(key:number,value:Partial<PurchaseItemInput>)=>setItems(prev=>prev.map(p=>p.key===key?{...p,...value}:p));
  const submit=async(share:boolean)=>{
    if(lock.current)return;setError('');
    if(!selected){setError('اختر العميل أولًا');return}
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){setError('صيغة التاريخ: YYYY-MM-DD');return}
    const payload={customerId:selected.id,purchasedAt:date,items:items.map(({key,...item})=>({...item,perfumeName:item.perfumeName.trim()})),...(favoritesDirty?{favoriteNoteIds:favorites}:{})};
    for(let i=0;i<payload.items.length;i++){const item=payload.items[i]!;if(item.perfumeName.length<2){setError('أدخل اسم العطر رقم '+(i+1));return}if(!item.noteIds.includes(item.primaryNoteId)){setError('حدد نوتات العطر رقم '+(i+1)+' والنوتة الرئيسية');return}}
    const signature=JSON.stringify(payload);if(retry.current?.signature!==signature)retry.current={signature,id:newOperationId()};
    const dto:NewPurchaseBatchDto={...payload,operationId:retry.current!.id};
    lock.current=true;setSaving(share?'share':'save');
    try{await (share?onSaveAndShare(dto):onSave(dto))}catch(e){setError(e instanceof Error?e.message:'تعذر حفظ العملية')}finally{lock.current=false;setSaving(null)}
  };
  return <View style={{gap:14}}>
    <ScreenHeading eyebrow="PURCHASE / NEW" title="شراء جديد" description="سجل عدة عطور للعميل ضمن عملية واحدة." icon="▤"/>
    <Card style={{gap:10}}>
      <SectionHeading title="بيانات العملية" icon="♙"/>
      {selected?<View style={{flexDirection:'row-reverse',alignItems:'center',gap:8,backgroundColor:C.goldLight,padding:10,borderRadius:10}}><View style={{flex:1,minWidth:0}}><AText weight="bold" size={13}>{selected.name}</AText><AText size={10} color={C.muted}>+{selected.phone}</AText></View><Button title="تغيير" variant="outline" disabled={saving!==null} onPress={()=>{setSelected(null);setSearch('')}}/></View>:<>
        <Field label="بحث عن العميل *" value={search} onChangeText={setSearch} placeholder="اسم العميل أو رقم الهاتف" editable={saving===null}/>
        {searching?<AText size={10} color={C.muted}>جاري البحث...</AText>:null}<ErrorText message={searchError}/>
        {results.map(c=><Pressable key={c.id} onPress={()=>{setSelected(c);setSearch('')}} style={{padding:9,borderRadius:8,borderWidth:1,borderColor:C.line,backgroundColor:C.white}}><AText weight="bold" size={12}>{c.name}</AText><AText size={10} color={C.muted}>+{c.phone}</AText></Pressable>)}
        <Button title="تسجيل عميل جديد" variant="outline" onPress={onCreateCustomer}/>
      </>}
      <Field label="تاريخ الشراء *" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" editable={saving===null}/>
    </Card>
    {items.map((item,index)=><Card key={item.key} style={{gap:10}}>
      <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center'}}><AText weight="extra" size={14}>العطر {index+1}</AText>{items.length>1?<Button title="إزالة" variant="outline" disabled={saving!==null} onPress={()=>setItems(prev=>prev.filter(p=>p.key!==item.key))} style={{minHeight:34,paddingHorizontal:12,paddingVertical:4}}/>:null}</View>
      <Field label="اسم العطر *" value={item.perfumeName} onChangeText={v=>patch(item.key,{perfumeName:v})} placeholder="مثال: عود ملكي" editable={saving===null}/>
      <View style={{flexDirection:'row-reverse',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:7}}><AText weight="bold" size={11}>تقييم العميل *</AText><Stars rating={item.rating} onChange={saving===null?v=>patch(item.key,{rating:v}):undefined} size={24}/></View>
      <NotePicker label="نوتات العطر *" selected={item.noteIds} primary={item.primaryNoteId} requirePrimary onChange={(ids,primary)=>patch(item.key,{noteIds:ids,primaryNoteId:primary||''})} disabled={saving!==null}/>
    </Card>)}
    <Button title="＋ إضافة عطر آخر" variant="outline" disabled={saving!==null||items.length>=30} onPress={()=>{const key=nextKey.current++;setItems(prev=>[...prev,blank(key)])}}/>
    <Card style={{gap:8}}><NotePicker label="النوتات المفضلة للعميل (اختياري)" selected={favorites} onChange={ids=>{setFavorites(ids);setFavoritesDirty(true)}} disabled={saving!==null||!selected}/></Card>
    <Card style={{gap:10}}><AText weight="bold" size={13}>ملخص العملية</AText><AText color={C.muted} size={11}>{items.length} عطر · عملية شراء واحدة</AText><ErrorText message={error}/>
      <View style={{flexDirection:width>=480?'row-reverse':'column',gap:8}}><Button title="حفظ العملية" loading={saving==='save'} disabled={saving!==null} onPress={()=>void submit(false)} style={{flex:1,minWidth:0}}/><Button title="حفظ وإرسال نص" variant="outline" loading={saving==='share'} disabled={saving!==null} onPress={()=>void submit(true)} style={{flex:1,minWidth:0}}/></View>
    </Card>
  </View>
}
