import React,{useEffect,useState} from 'react';
import { Pressable,TextInput,View,useWindowDimensions } from 'react-native';
import { PurchaseOperationEditor } from '../components/PurchaseOperationEditor';
import { api } from '../lib/api';
import { AText,Button,Card,Empty,ErrorText,NoteTag,ScreenHeading,Stars } from '../components/UI';
import { C,FONT } from '../theme/colors';
import { arDate,noteLabel } from '../lib/notes';
import { PageResult,Purchase } from '../lib/types';

const PAGE_SIZE=15;
const EMPTY:PageResult<Purchase>={items:[],total:0,page:1,pageSize:PAGE_SIZE,totalPages:0};

export function PurchasesScreen({token,onAdd,onCustomer,onRatingChanged}:{token:string;purchases?:Purchase[];onAdd:()=>void;onCustomer:(id:string)=>void;onRatingChanged:()=>Promise<void>}){
  const [search,setSearch]=useState('');const [page,setPage]=useState(1);const [result,setResult]=useState<PageResult<Purchase>>(EMPTY);
  const [revision,setRevision]=useState(0);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
  const {width}=useWindowDimensions();const table=Math.min(1350,width-(width>=820?276:38))>=790;
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(()=>{
      setLoading(true);setError('');
      api.purchases(token,search,page,PAGE_SIZE).then(data=>{if(active){if(page>Math.max(1,data.totalPages))setPage(Math.max(1,data.totalPages));else setResult(data)}})
        .catch(e=>{if(active)setError(e instanceof Error?e.message:'تعذر تحميل سجل المشتريات')})
        .finally(()=>{if(active)setLoading(false)});
    },220);
    return()=>{active=false;clearTimeout(timer)};
  },[token,search,page,revision]);
  const pageCount=Math.max(1,result.totalPages);
  return <View style={{gap:17}}>
    <View style={{flexDirection:'row-reverse',alignItems:'center',flexWrap:'wrap',gap:12}}>
      <View style={{flex:1,minWidth:Math.min(245,Math.max(0,width-52))}}><ScreenHeading eyebrow="PURCHASES / HISTORY" title="المشتريات" description="العطور المسجلة ضمن عمليات الشراء وتقييم كل عطر، مرتبطة بملفات العملاء." icon="▤"/></View>
      <Button title="＋ شراء جديد" onPress={onAdd}/>
    </View>
    <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}>
      <TextInput value={search} onChangeText={value=>{setSearch(value);setPage(1)}} placeholder="اسم العميل، العطر أو النوتة..." placeholderTextColor={C.muted}
        returnKeyType="search" style={{height:46,minWidth:0,width:width<520?'100%':undefined,flexGrow:1,maxWidth:490,borderRadius:11,backgroundColor:'#FFFDFC',borderColor:C.line,borderWidth:1,paddingHorizontal:13,fontFamily:FONT.regular,textAlign:'right',writingDirection:'rtl',color:C.ink,fontSize:12}}/>
      <AText size={10} color={C.muted}>{result.total} عطر</AText>
    </View>
    <ErrorText message={error}/>
    <Card style={{gap:10}}>
      <AText weight="bold" size={15}>سجل العطور المشتراة</AText>
      {table?<View style={{flexDirection:'row-reverse',padding:12,borderRadius:9,backgroundColor:'#FBF2ED'}}>
        {['العميل','العطر','النوتة','التاريخ','التقييم'].map(x=><AText key={x} style={{flex:1}} color="#896D5A" weight="bold" size={10}>{x}</AText>)}
      </View>:null}
      {loading?<Empty text="جاري تحميل سجل المشتريات..."/>:!result.items.length?<Empty text={search.trim()?'لا توجد عطور مطابقة':'لا توجد عطور مسجلة'}/>:result.items.map(p=><View key={p.id} style={{paddingVertical:table?13:15,borderBottomWidth:1,borderBottomColor:C.line,gap:8}}><Pressable onPress={()=>onCustomer(p.customerId)} style={{gap:8}}>
        {table?<View style={{flexDirection:'row-reverse',alignItems:'center',gap:5}}>
          <AText color={C.goldDeep} weight="bold" style={{flex:1}} size={10}>{p.customer?.name||'العميل'}</AText>
          <AText weight="bold" style={{flex:1}} size={11}>{p.perfumeName}</AText>
          <AText color={C.muted} style={{flex:1}} size={10}>{noteLabel(p.primaryNoteId)}</AText>
          <AText color={C.muted} style={{flex:1}} size={9}>{arDate(p.purchasedAt)}</AText>
          <View style={{flex:1}}><Stars rating={p.rating} size={13}/></View>
        </View>:<>
          <View style={{flexDirection:'row-reverse',justifyContent:'space-between',gap:8,alignItems:'center',flexWrap:'wrap'}}>
            <AText weight="bold" size={13}>{p.perfumeName}</AText><Stars rating={p.rating} size={15}/>
          </View>
          <View style={{flexDirection:'row-reverse',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
            <AText size={10} color={C.goldDeep}>{p.customer?.name||'العميل'}</AText>
            <AText size={10} color={C.muted}>{arDate(p.purchasedAt)}</AText>
          </View>
          <AText size={10} color={C.muted}>النوتة الرئيسية: {noteLabel(p.primaryNoteId)}</AText>
          <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:6}}>{p.noteIds.map(id=><NoteTag key={id} id={id}/>)}</View>
        </>}
      </Pressable>
        <PurchaseOperationEditor token={token} purchase={p} onChanged={async()=>{setRevision(v=>v+1);await onRatingChanged()}}/>
      </View>)}
    </Card>
    {result.totalPages>1?<View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}>
      <Button title="السابق" variant="light" disabled={page<=1||loading} onPress={()=>setPage(value=>Math.max(1,value-1))}/>
      <AText size={10} color={C.muted}>صفحة {page} من {pageCount} · {result.total} عطر</AText>
      <Button title="التالي" variant="light" disabled={page>=pageCount||loading} onPress={()=>setPage(value=>Math.min(pageCount,value+1))}/>
    </View>:null}
  </View>;
}
