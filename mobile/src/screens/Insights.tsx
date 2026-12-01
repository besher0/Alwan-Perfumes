import React,{useEffect,useState} from 'react';
import { Pressable,TextInput,View,useWindowDimensions } from 'react-native';
import { api } from '../lib/api';
import { Customer,CustomerAnalytics,NoteStat } from '../lib/types';
import { C,FONT } from '../theme/colors';
import { AText,Button,Card,Empty,ErrorText,NoteTag,NoteArtwork,ScreenHeading,SectionHeading } from '../components/UI';

function Bars({rows,kind}:{rows:NoteStat[];kind:'rating'|'count'}){
  const max=kind==='count'?Math.max(1,...rows.map(r=>r.count)):5;
  return <View style={{gap:15}}>
    {!rows.length?<Empty text="التحليلات ستظهر بمجرد تسجيل شراء وتقييم."/>:rows.map(n=>{
      const value=kind==='count'?n.count:n.avgRating;
      return <View key={n.noteId} style={{flexDirection:'row-reverse',gap:9,alignItems:'center'}}>
        <NoteArtwork id={n.noteId} size={34}/>
        <AText weight="bold" size={10} style={{width:65}}>{n.name}</AText>
        <View style={{flex:1,minWidth:0,backgroundColor:'#F1E7DF',height:9,borderRadius:10,overflow:'hidden'}}>
          <View style={{alignSelf:'flex-end',height:'100%',borderRadius:10,width:(Math.min(100,value/max*100)+'%') as any,backgroundColor:kind==='rating'?C.gold:C.rose}}/>
        </View>
        <AText weight="bold" color={C.goldDeep} size={10} style={{minWidth:44,textAlign:'left'}}>{kind==='count'?n.count+' ×':n.avgRating.toFixed(1)+' ★'}</AText>
      </View>;
    })}
  </View>;
}

function MiniStat({title,value,image}:{title:string;value:string|number;image?:string}){
  const {width}=useWindowDimensions();
  return <Card style={{flexGrow:1,flexBasis:width<430?'45%':160,minWidth:0,minHeight:110,gap:9,padding:16}}>
    <AText color={C.muted} size={10}>{title}</AText>
    <View style={{flexDirection:'row-reverse',gap:8,alignItems:'center'}}>
      {image?<NoteArtwork id={image} size={width<430?32:49}/>:null}
      <AText weight="extra" size={image?14:22}>{value}</AText>
    </View>
  </Card>;
}

export function InsightsScreen({token,initialCustomerId,onSelectCustomer,onShareText,onSharePdf,sharing}:{
 sharing:'pdf'|'text'|null;token:string;initialCustomerId:string;onSelectCustomer:(id:string)=>void;
 onShareText:(id:string)=>Promise<void>;onSharePdf:(id:string)=>Promise<void>;
}){
  const [stats,setStats]=useState<CustomerAnalytics|null>(null);const [customer,setCustomer]=useState<Customer|null>(null);
  const [error,setError]=useState('');const [selectedId,setSelectedId]=useState(initialCustomerId);
  const [search,setSearch]=useState('');const [results,setResults]=useState<Customer[]>([]);
  const [searching,setSearching]=useState(false);const [searchError,setSearchError]=useState('');
  const {width}=useWindowDimensions();const wide=Math.min(1350,width-(width>=820?276:38))>=900;

  useEffect(()=>{setSelectedId(initialCustomerId)},[initialCustomerId]);
  useEffect(()=>{
    if(!selectedId){setStats(null);setCustomer(null);setError('');return}
    let active=true;setStats(null);setCustomer(null);setError('');
    Promise.all([api.customer(token,selectedId),api.analytics(token,selectedId)])
      .then(([c,data])=>{if(active){setCustomer(c);setStats(data)}})
      .catch(e=>{if(active)setError(e instanceof Error?e.message:'تعذر تحميل التحليلات')});
    return()=>{active=false};
  },[token,selectedId]);

  useEffect(()=>{
    const q=search.trim();
    if(q.length<2){setResults([]);setSearchError('');setSearching(false);return}
    let active=true;
    const timer=setTimeout(()=>{
      setSearching(true);setSearchError('');
      api.customers(token,q,1,8).then(data=>{if(active)setResults(data.items)})
        .catch(e=>{if(active)setSearchError(e instanceof Error?e.message:'تعذر البحث عن العملاء')})
        .finally(()=>{if(active)setSearching(false)});
    },300);
    return()=>{active=false;clearTimeout(timer)};
  },[token,search]);

  const choose=(c:Customer)=>{setSelectedId(c.id);onSelectCustomer(c.id);setSearch('');setResults([]);};
  const clearSelection=()=>{setSelectedId('');onSelectCustomer('');setCustomer(null);setStats(null);setSearch('');setResults([]);};

  return <View style={{gap:16}}>
    <ScreenHeading eyebrow="TASTE / PERSONAL ANALYTICS" title="تحليلات الذوق" description="ابحث عن عميل محدد لعرض بصمته العطرية ومشترياته فقط." icon="▥"/>
    <Card style={{gap:12}}>
      <SectionHeading title="ابحث عن العميل" icon="⌕" description="اكتب الاسم أو رقم الهاتف. لن تظهر قائمة العملاء كاملة."/>
      <TextInput value={search} onChangeText={setSearch} placeholder="اسم العميل أو رقم هاتفه..." placeholderTextColor={C.muted}
        returnKeyType="search" style={{height:47,borderWidth:1,borderColor:C.line,borderRadius:12,backgroundColor:'#FFFDFC',paddingHorizontal:14,fontFamily:FONT.regular,textAlign:'right',writingDirection:'rtl',color:C.ink,fontSize:12}}/>
      {search.length>0&&search.trim().length<2?<AText size={10} color={C.muted}>اكتب حرفين على الأقل لبدء البحث.</AText>:null}
      {searching?<Empty text="جاري البحث..."/>:null}
      <ErrorText message={searchError}/>
      {!searching&&search.trim().length>=2&&!results.length&&!searchError?<Empty text="لا يوجد عميل مطابق لهذا البحث"/>:null}
      {results.map(c=><Pressable key={c.id} onPress={()=>choose(c)} style={{flexDirection:'row-reverse',alignItems:'center',gap:10,padding:12,borderRadius:11,borderWidth:1,borderColor:C.line,backgroundColor:'#FFFCF9'}}>
        <View style={{width:39,height:39,borderRadius:12,backgroundColor:'#EDDFD1',alignItems:'center',justifyContent:'center'}}><AText weight="bold" color="#7A5036">{c.name[0]}</AText></View>
        <View style={{flex:1,minWidth:0,gap:2}}><AText weight="bold" size={12}>{c.name}</AText><AText color={C.muted} size={10}>{'+'+c.phone}</AText></View>
        <AText color={C.gold} weight="bold" size={10}>اختيار ←</AText>
      </Pressable>)}
      {customer?<View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10,borderTopWidth:1,borderTopColor:C.line,paddingTop:12}}>
        <View style={{flex:1,minWidth:0,gap:3}}><AText color={C.muted} size={9}>العميل المحدد</AText><AText weight="bold" size={13}>{customer.name}</AText></View>
        <Button title="تغيير العميل" variant="light" onPress={clearSelection}/>
      </View>:null}
    </Card>
    {!selectedId?<Card><Empty text="ابدأ بالبحث عن اسم العميل أو رقم هاتفه لعرض تحليلاته."/></Card>:!stats?<Card><Empty text="جاري تحميل تحليلات العميل..."/></Card>:<>
      <ErrorText message={error}/>
      <View style={{flexDirection:'row-reverse',gap:12,flexWrap:'wrap'}}>
        <MiniStat title="عمليات الشراء" value={stats.operationCount??stats.purchaseCount}/>
        <MiniStat title="العطور المشتراة" value={stats.purchaseCount}/>
        <MiniStat title="النوتة الأكثر إعجابًا" value={stats.mostLiked[0]?stats.mostLiked[0].name+' ('+stats.mostLiked[0].avgRating.toFixed(1)+' ★)':'—'} image={stats.mostLiked[0]?.noteId}/>
        <MiniStat title="النوتة الأكثر شراءً" value={stats.mostPurchased[0]?stats.mostPurchased[0].name+' ('+stats.mostPurchased[0].count+' ×)':'—'} image={stats.mostPurchased[0]?.noteId}/>
      </View>
      <View style={{flexDirection:wide?'row-reverse':'column',gap:14}}>
        <Card style={{flex:wide?1.2:undefined,minWidth:0}}><SectionHeading title="النوتات الأعلى تقييمًا" icon="☆" description="متوسط النجوم لكل نوتة ظهرت في مشتريات هذا العميل"/><Bars rows={stats.mostLiked} kind="rating"/></Card>
        <Card style={{flex:wide?1:undefined,minWidth:0}}><SectionHeading title="النوتات الأكثر شراءً" icon="▤" description="عدد العطور التي احتوت على كل نوتة"/><Bars rows={stats.mostPurchased} kind="count"/></Card>
      </View>
      <Card style={{gap:13}}>
        <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10}}>
          <View style={{flex:1,minWidth:0}}><SectionHeading title="النوتات التي اختارها العميل كمفضّلة" icon="♡" description="تفضيلات صريحة، مستقلة عن التقييمات وتكرار الشراء"/></View>
          <View style={{flexDirection:'row-reverse',gap:8,flexWrap:'wrap'}}>
            <Button title="إرسال PDF" loading={sharing==='pdf'} disabled={sharing!==null} variant="light" onPress={()=>{setError('');void onSharePdf(selectedId).catch(e=>setError(e instanceof Error?e.message:'تعذر إنشاء ملف PDF'))}}/>
            <Button title="إرسال نص" loading={sharing==='text'} disabled={sharing!==null} variant="outline" onPress={()=>{setError('');void onShareText(selectedId).catch(e=>setError(e instanceof Error?e.message:'تعذر إرسال النص'))}}/>
          </View>
        </View>
        <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:7}}>{stats.favoriteNoteIds.length?stats.favoriteNoteIds.map(noteId=><NoteTag key={noteId} id={noteId}/>):<AText color={C.muted} size={11}>لا توجد تفضيلات مسجلة.</AText>}</View>
      </Card>
    </>}
  </View>;
}
