import React from 'react';
import type {WorkspaceScrollProps} from './WorkspaceScroll';

// The browser owns this scrolling area, independently of native ScrollView
// measurements. Its content can grow without resizing the viewport or header.
export function WorkspaceScroll({children,paddingHorizontal,paddingTop}:WorkspaceScrollProps){
 return <div data-elwan-workspace="scroll" style={{position:'relative',flex:'1 1 0%',minHeight:0,minWidth:0,width:'100%',overflowY:'auto',overflowX:'hidden',overscrollBehaviorY:'contain'}}>
  <div style={{boxSizing:'border-box',width:'100%',minHeight:'100%',display:'flex',flexDirection:'column',paddingInline:paddingHorizontal,paddingTop,paddingBottom:45}}>
   {children}
  </div>
 </div>;
}
