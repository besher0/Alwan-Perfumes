import React,{useRef,useState} from 'react';
import {Modal,Pressable,ScrollView,TextInput,View,useWindowDimensions} from 'react-native';
import {api} from '../lib/api';
import {Purchase,PurchaseItemInput} from '../lib/types';
import {FALLBACK_NOTES,noteLabel} from '../lib/notes';
import {C,FONT} from '../theme/colors';
import {AText,Button,Card,ErrorText,Field,NoteArtwork,SectionHeading,Stars} from './UI';

type Draft=PurchaseItemInput&{id?:string;key:number};
type Props={token:string;purchase:Purchase;onChanged:()=>Promise<void>};
export function PurchaseOperationEditor({token,purchase,onChanged}:Props){
  const [visible,setVisible]=useState(false);
  const [items,setItems]=useState<Draft[]>([]);
  const [date,setDate]=useState('');
  const [revision,setRevision]=useState('');
  const [customer,setCustomer]=useState('');
  const [busy,setBusy]=useState<'load'|'save'|'delete'|null>(null);
  const [error,setError]=useState('');
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [picking,setPicking]=useState<number|null>(null);
  const [search,setSearch]=useState('');
  const next=useRef(1);const lock=useRef(false);
  const {height,width}=useWindowDimensions();
  const operationId=purchase.operationId||purchase.id;
  const open=async()=>{
    if(lock.current)return;
    lock.current=true;setVisible(true);setBusy('load');setError('');setItems([]);setConfirmDelete(false);setPicking(null);
    try{
      const result=await api.purchaseOperation(token,operationId);
      const rows=result?.items;
      if(typeof result?.revision!=='string')throw new Error('استجابة العملية غير صالحة. يرجى تحديث الخادم.');
      setRevision(result.revision);
      if(!Array.isArray(rows)||!rows.length)throw new Error('عملية الشراء غير موجودة');
      setItems(rows.map(p=>({id:p.id,key:next.current++,perfumeName:p.perfumeName,rating:p.rating,primaryNoteId:p.primaryNoteId,noteIds:[...p.noteIds]})));
      setDate(rows[0]!.purchasedAt);setCustomer(rows[0]!.customer?.name||purchase.customer?.name||'العميل');
    }catch(e){setError(e instanceof Error?e.message:'تعذر تحميل العملية')}
    finally{lock.current=false;setBusy(null)}
  };
  const close=()=>{if(!lock.current){setVisible(false);setPicking(null);setConfirmDelete(false)}};
  const patch=(key:number,value:Partial<PurchaseItemInput>)=>setItems(prev=>prev.map(item=>item.key===key?{...item,...value}:item));
  const selected=items.find(item=>item.key===picking);
  const toggle=(item:Draft,id:string)=>{
    const ids=item.noteIds.includes(id)?item.noteIds.filter(x=>x!==id):[...item.noteIds,id];
    patch(item.key,{noteIds:ids,primaryNoteId:ids.includes(item.primaryNoteId)?item.primaryNoteId:ids[0]||''});
  };
  const save=async()=>{
    if(lock.current||!items.length)return;
    setError('');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){setError('صيغة التاريخ: YYYY-MM-DD');return}
    const payload=items.map(({key,...item})=>({...item,perfumeName:item.perfumeName.trim()}));
    for(const [index,item] of payload.entries()){
      if(item.perfumeName.length<2||item.perfumeName.length>120){setError('تحقق من اسم العطر رقم '+(index+1));return}
      if(!item.noteIds.includes(item.primaryNoteId)){setError('حدد النوتات والنوتة الرئيسية للعطر رقم '+(index+1));return}
    }
    lock.current=true;setBusy('save');
    try{await api.editPurchaseOperation(token,operationId,{revision,purchasedAt:date,items:payload});setVisible(false)}
    catch(e){setError(e instanceof Error?e.message:'تعذر حفظ العملية');return}
    finally{lock.current=false;setBusy(null)}
    await onChanged();
  };
  const remove=async()=>{
    if(lock.current||!confirmDelete)return;
    lock.current=true;setBusy('delete');setError('');
    try{await api.deletePurchaseOperation(token,operationId,revision);setVisible(false)}
    catch(e){setError(e instanceof Error?e.message:'تعذر حذف العملية');return}
    finally{lock.current=false;setBusy(null)}
    await onChanged();
  };
  return <View style={{gap:6}}>
    <Button title="تعديل العملية" variant="light" onPress={()=>void open()} style={{alignSelf:'flex-start'}}/>
    <Modal visible={visible} transparent animationType="fade" onRequestClose={()=>{if(lock.current)return;if(picking!==null)setPicking(null);else if(confirmDelete)setConfirmDelete(false);else close()}}>
      <View style={{flex:1,backgroundColor:'#302724B8',alignItems:'center',justifyContent:'center',padding:12}}>
        <View accessibilityViewIsModal style={{width:'100%',maxWidth:650,maxHeight:Math.max(180,height*.9),minHeight:0,backgroundColor:C.paper,borderRadius:18,borderWidth:1,borderColor:C.line,overflow:'hidden'}}>
          <View style={{padding:16,borderBottomWidth:1,borderColor:C.line,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',gap:8}}>
            <SectionHeading title={confirmDelete?'حذف عملية الشراء؟':selected?'اختيار نوتات العطر':'تعديل عملية الشراء'} icon={confirmDelete?'!':'✎'}/>
            <Pressable disabled={busy!==null} accessibilityLabel="إغلاق" onPress={()=>{if(selected)setPicking(null);else if(confirmDelete)setConfirmDelete(false);else close()}} hitSlop={8}><AText color={C.muted} size={22}>×</AText></Pressable>
          </View>
          <ScrollView style={{flexShrink:1,minHeight:0}} keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:12}}>
            {busy==='load'?<AText color={C.muted}>جاري تحميل العملية...</AText>:confirmDelete?<View style={{gap:12}}>
              <View style={{backgroundColor:'#FBEEEB',borderRadius:12,padding:12,borderWidth:1,borderColor:'#EBD0CB'}}><AText color={C.error} size={12}>سيتم حذف جميع العطور والتقييمات التابعة لهذه العملية نهائيًا. لا يمكن التراجع عن هذا الإجراء.</AText></View>
              <ErrorText message={error}/>
            </View>:selected?<View style={{gap:10}}>
              <TextInput value={search} onChangeText={setSearch} placeholder="بحث عن نوتة..." placeholderTextColor={C.muted} style={{height:42,borderWidth:1,borderColor:C.line,borderRadius:10,paddingHorizontal:10,backgroundColor:C.white,fontFamily:FONT.regular,textAlign:'right',color:C.ink}}/>
              <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:6}}>
                {FALLBACK_NOTES.filter(n=>n.nameAr.includes(search.trim())||n.id.includes(search.trim().toLowerCase())).map(n=>{
                  const checked=selected.noteIds.includes(n.id);
                  return <Pressable key={n.id} accessibilityRole="checkbox" accessibilityState={{checked}} onPress={()=>toggle(selected,n.id)} style={{width:width>=600?'31%':'48%',minWidth:0,minHeight:44,flexDirection:'row-reverse',alignItems:'center',gap:5,padding:6,borderRadius:8,borderWidth:1,borderColor:checked?C.gold:C.line,backgroundColor:checked?C.goldLight:C.white}}>
                    <AText color={C.goldDeep} size={12}>{checked?'✓':'○'}</AText><NoteArtwork id={n.id} size={24}/><AText size={10} style={{flex:1}}>{n.nameAr}</AText>
                  </Pressable>
                })}
              </View>
              <AText weight="bold" size={11}>النوتة الرئيسية *</AText>
              <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:6}}>{selected.noteIds.map(id=><Button key={id} title={(selected.primaryNoteId===id?'◉ ':'○ ')+noteLabel(id)} variant={selected.primaryNoteId===id?'light':'outline'} onPress={()=>patch(selected.key,{primaryNoteId:id})}/>)}</View>
            </View>:<>
              {items.length>0?<><Card style={{gap:8}}><AText weight="bold" size={13}>{customer}</AText><AText color={C.muted} size={10}>{items.length} عطر · عملية شراء واحدة</AText><Field label="تاريخ الشراء *" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" editable={busy===null}/></Card>
              {items.map((item,index)=><Card key={item.key} style={{gap:10}}>
                <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',gap:8}}><AText weight="extra" size={14}>العطر {index+1}</AText>{items.length>1?<Button title="إزالة من العملية" variant="outline" disabled={busy!==null} onPress={()=>setItems(prev=>prev.filter(p=>p.key!==item.key))}/>:null}</View>
                <Field label="اسم العطر *" value={item.perfumeName} onChangeText={v=>patch(item.key,{perfumeName:v})} editable={busy===null}/>
                <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8}}><AText weight="bold" size={11}>تقييم العميل *</AText><Stars rating={item.rating} onChange={busy===null?v=>patch(item.key,{rating:v}):undefined} size={24}/></View>
                <Button title={'تعديل النوتات ('+item.noteIds.length+')'} variant="outline" disabled={busy!==null} onPress={()=>{setSearch('');setPicking(item.key)}}/>
                <AText color={C.muted} size={10}>{item.noteIds.map(noteLabel).join('، ')}</AText>
                <AText color={C.goldDeep} size={10}>الرئيسية: {item.primaryNoteId?noteLabel(item.primaryNoteId):'—'}</AText>
              </Card>)}
              <Button title="＋ إضافة عطر آخر" variant="outline" disabled={busy!==null||items.length>=30} onPress={()=>setItems(prev=>[...prev,{key:next.current++,perfumeName:'',rating:5,noteIds:[],primaryNoteId:''}])}/>
              </>:null}
              <ErrorText message={error}/>
            </>}
          </ScrollView>
          <View style={{padding:12,borderTopWidth:1,borderColor:C.line,gap:8}}>
            {selected?<Button title="العودة إلى العملية" disabled={!selected.noteIds.includes(selected.primaryNoteId)} onPress={()=>setPicking(null)}/>:confirmDelete?<><Button title="تأكيد حذف العملية نهائيًا" variant="danger" loading={busy==='delete'} disabled={busy!==null} onPress={()=>void remove()}/><Button title="رجوع" variant="outline" disabled={busy!==null} onPress={()=>{setConfirmDelete(false);setError('')}}/></>:<>
              {items.length>0?<><Button title="حفظ التعديلات" loading={busy==='save'} disabled={busy!==null} onPress={()=>void save()}/><View style={{flexDirection:'row-reverse',gap:8}}><Button title="إلغاء" variant="outline" disabled={busy!==null} onPress={close} style={{flex:1}}/><Button title="حذف العملية" variant="danger" disabled={busy!==null} onPress={()=>{setConfirmDelete(true);setError('')}} style={{flex:1}}/></View></>:<Button title="إغلاق" variant="outline" disabled={busy!==null} onPress={close}/>}
            </>}
          </View>
        </View>
      </View>
    </Modal>
  </View>;
}
