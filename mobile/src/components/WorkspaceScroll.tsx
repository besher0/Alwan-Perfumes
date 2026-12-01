import React from 'react';
import {ScrollView} from 'react-native';

export type WorkspaceScrollProps={children:React.ReactNode;paddingHorizontal:number;paddingTop:number};
export function WorkspaceScroll({children,paddingHorizontal,paddingTop}:WorkspaceScrollProps){
 return <ScrollView style={{flex:1,minHeight:0,minWidth:0,width:'100%'}} contentContainerStyle={{flexGrow:1,paddingHorizontal,paddingTop,paddingBottom:45}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>;
}
