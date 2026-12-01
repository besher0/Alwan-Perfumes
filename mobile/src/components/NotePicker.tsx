import React,{useState} from 'react';
import {Modal,Pressable,ScrollView,TextInput,View,useWindowDimensions} from 'react-native';
import {AText,Button,NoteArtwork} from './UI';
import {FALLBACK_NOTES,noteLabel} from '../lib/notes';
import {C,FONT} from '../theme/colors';

export function NotePicker({label,selected,onChange,primary,requirePrimary=false,disabled=false}:{label:string;selected:string[];onChange:(ids:string[],primary?:string)=>void;primary?:string;requirePrimary?:boolean;disabled?:boolean}){
  const [visible,setVisible]=useState(false);const [search,setSearch]=useState('');
  const [draft,setDraft]=useState<string[]>([]);const [draftPrimary,setDraftPrimary]=useState('');
  const {width,height}=useWindowDimensions();
  const open=()=>{setDraft([...selected]);setDraftPrimary(primary||selected[0]||'');setSearch('');setVisible(true)};
  const toggle=(id:string)=>{const next=draft.includes(id)?draft.filter(x=>x!==id):[...draft,id];setDraft(next);if(!next.includes(draftPrimary))setDraftPrimary(next[0]||'')};
  const shown=FALLBACK_NOTES.filter(n=>n.nameAr.includes(search.trim())||n.id.includes(search.trim().toLowerCase()));
  const columns=width>=700?4:width>=460?3:2;
  return <View style={{gap:6}}>
    <Pressable disabled={disabled} accessibilityRole="button" onPress={open} style={{minHeight:42,flexDirection:'row-reverse',alignItems:'center',gap:7,padding:8,borderRadius:10,borderWidth:1,borderColor:C.line,backgroundColor:C.white,opacity:disabled?0.5:1}}>
      <View style={{width:16,height:16,borderWidth:1,borderColor:C.gold,borderRadius:3,alignItems:'center',justifyContent:'center',backgroundColor:selected.length?C.goldDeep:'transparent'}}><AText color={C.white} size={10}>{selected.length?'✓':''}</AText></View>
      <AText weight="bold" size={11} style={{flex:1}}>{label}</AText><AText size={10} color={C.muted}>{selected.length} مختارة  ⌄</AText>
    </Pressable>
    {selected.length>0?<AText size={10} color={C.muted}>{selected.map(noteLabel).join('، ')}</AText>:null}
    {requirePrimary&&primary?<AText size={10} color={C.goldDeep}>الرئيسية: {noteLabel(primary)}</AText>:null}
    <Modal visible={visible} transparent animationType="fade" onRequestClose={()=>setVisible(false)}>
      <View style={{flex:1,backgroundColor:'#0007',justifyContent:'center',alignItems:'center',padding:12}}>
        <View style={{width:'100%',maxWidth:680,maxHeight:Math.max(180,height*.88),backgroundColor:C.paper,borderRadius:16,padding:12,gap:9}}>
          <View style={{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between'}}><AText weight="bold" size={14}>{label}</AText><Pressable accessibilityLabel="إغلاق" onPress={()=>setVisible(false)} hitSlop={10}><AText size={18} color={C.muted}>×</AText></Pressable></View>
          <TextInput value={search} onChangeText={setSearch} placeholder="بحث عن نوتة..." placeholderTextColor={C.muted} style={{height:38,borderWidth:1,borderColor:C.line,borderRadius:9,paddingHorizontal:9,fontFamily:FONT.regular,textAlign:'right',writingDirection:'rtl',color:C.ink,backgroundColor:C.white}}/>
          <ScrollView keyboardShouldPersistTaps="handled" style={{flexGrow:0,flexShrink:1,minHeight:0}} contentContainerStyle={{flexDirection:'row-reverse',flexWrap:'wrap',gap:5}}>
            {shown.map(n=>{const checked=draft.includes(n.id);return <Pressable key={n.id} accessibilityRole="checkbox" accessibilityState={{checked}} onPress={()=>toggle(n.id)} style={{width:(100/columns-2.5)+'%' as `${number}%`,minWidth:0,minHeight:43,flexDirection:'row-reverse',alignItems:'center',gap:4,borderRadius:6,borderWidth:1,borderColor:checked?C.gold:C.line,backgroundColor:checked?C.goldLight:C.white,padding:4}}>
              <View style={{width:13,height:13,borderRadius:3,borderWidth:1,borderColor:C.gold,backgroundColor:checked?C.goldDeep:C.white,alignItems:'center',justifyContent:'center'}}><AText color={C.white} size={9}>{checked?'✓':''}</AText></View><NoteArtwork id={n.id} size={24}/><AText size={9} style={{flex:1,minWidth:0,lineHeight:14}} numberOfLines={2}>{n.nameAr}</AText>
            </Pressable>})}
            {!shown.length?<AText size={11} color={C.muted}>لا توجد نوتات مطابقة</AText>:null}
          </ScrollView>
          {requirePrimary&&draft.length>0?<View style={{gap:5}}><AText size={10} weight="bold">النوتة الرئيسية *</AText><ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={{flexDirection:'row-reverse',gap:5}}>{draft.map(id=><Pressable key={id} onPress={()=>setDraftPrimary(id)} accessibilityRole="radio" accessibilityState={{checked:draftPrimary===id}} style={{padding:5,borderRadius:7,borderWidth:1,borderColor:C.gold,backgroundColor:draftPrimary===id?C.goldLight:C.white}}><AText size={10}>{draftPrimary===id?'◉ ':'○ '}{noteLabel(id)}</AText></Pressable>)}</ScrollView></View>:null}
          <View style={{flexDirection:'row-reverse',gap:8}}><Button title={'تأكيد ('+draft.length+')'} disabled={requirePrimary&&(!draft.length||!draftPrimary)} onPress={()=>{onChange(draft,requirePrimary?draftPrimary:undefined);setVisible(false)}} style={{flex:1,minHeight:38}}/><Button title="إلغاء" variant="outline" onPress={()=>setVisible(false)} style={{minHeight:38}}/></View>
        </View>
      </View>
    </Modal>
  </View>;
}
