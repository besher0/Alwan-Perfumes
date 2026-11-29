import React,{useState} from 'react';
import { View } from 'react-native';
import { api } from '../lib/api';
import { Purchase } from '../lib/types';
import { AText,Button,ErrorText,Stars } from './UI';

export function PurchaseRatingEditor({token,purchase,onSaved}:{token:string;purchase:Purchase;onSaved:(purchase:Purchase)=>Promise<void>}){
  const [editing,setEditing]=useState(false);
  const [rating,setRating]=useState(purchase.rating);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const save=async()=>{
    if(saving||rating===purchase.rating)return;
    setSaving(true);setError('');
    try{
      const updated=await api.updatePurchaseRating(token,purchase.id,rating);
      setEditing(false);
      await onSaved(updated);
    }catch(e){setError(e instanceof Error?e.message:'تعذر حفظ التقييم')}
    finally{setSaving(false)}
  };
  return <View style={{gap:8}}>
    {!editing?<Button title="تعديل التقييم" variant="light" onPress={()=>{setRating(purchase.rating);setError('');setEditing(true)}} style={{alignSelf:'flex-start'}}/>:<>
      <AText size={11} weight="bold">تقييم العطر الجديد</AText>
      <Stars rating={rating} onChange={v=>{if(!saving)setRating(v)}} size={28}/>
      <View style={{flexDirection:'row-reverse',gap:8,flexWrap:'wrap'}}>
        <Button title="حفظ التقييم" onPress={save} loading={saving} disabled={saving||rating===purchase.rating}/>
        <Button title="إلغاء" variant="outline" disabled={saving} onPress={()=>{setEditing(false);setError('')}}/>
      </View>
    </>}
    <ErrorText message={error}/>
  </View>;
}
