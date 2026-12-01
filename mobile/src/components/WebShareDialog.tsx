import React,{useState} from 'react';
import {Modal,View,ScrollView,Linking} from 'react-native';
import {AText,Button,ErrorText} from './UI';
import {C} from '../theme/colors';
import {openReportPreview} from '../lib/reportPreview';

export type WebShareData={kind:'text';phone:string;url:string}|{kind:'pdf';phone:string;url:string;html:string};

export function WebShareDialog({data,onClose}:{data:WebShareData;onClose:()=>void}){
  const [error,setError]=useState('');
  const openReport=()=>{
    if(data.kind!=='pdf')return;
    setError('');
    try{openReportPreview(data.html)}catch(e){setError(e instanceof Error?e.message:'تعذر فتح معاينة التقرير')}
  };
  const openChat=()=>{
    setError('');
    void Linking.openURL(data.url).catch(()=>setError('تعذر فتح واتساب. تحقق من سماح المتصفح بفتح الروابط.'));
  };
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={{flex:1,backgroundColor:'#302724B8',justifyContent:'center',alignItems:'center',padding:16}}>
      <View accessibilityViewIsModal style={{width:'100%',maxWidth:460,maxHeight:'90%',borderRadius:20,backgroundColor:C.paper,borderColor:C.line,borderWidth:1}}>
        <ScrollView contentContainerStyle={{padding:20,gap:12}}>
          <AText weight="extra" size={18}>{data.kind==='pdf'?'مشاركة تقرير PDF':'إرسال ملخص العميل'}</AText>
          <View style={{padding:10,borderRadius:10,backgroundColor:C.goldLight}}>
            <AText color={C.goldDeep} size={11}>رقم العميل</AText><AText weight="bold" size={13} style={{writingDirection:'ltr',textAlign:'right'}}>+{data.phone}</AText>
          </View>
          {data.kind==='pdf'?<>
            <AText size={12}>افتح التقرير واختر «حفظ بتنسيق PDF» من نافذة الطباعة، ثم افتح محادثة العميل وأرفق الملف المحفوظ.</AText>
            <Button title="معاينة وطباعة / حفظ PDF" onPress={openReport}/>
            <Button title="فتح محادثة واتساب" variant="light" onPress={openChat}/>
          </>:<>
            <AText size={12}>افتح محادثة العميل بالملخص الجاهز، وراجع الرسالة قبل إرسالها.</AText>
            <Button title="فتح محادثة واتساب" onPress={openChat}/>
          </>}
          <ErrorText message={error}/>
          <Button title="إغلاق" variant="outline" onPress={onClose}/>
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
