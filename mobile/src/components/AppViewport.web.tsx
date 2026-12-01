import React from 'react';

// Keep the application in a bounded viewport. The workspace ScrollView owns
// vertical scrolling; temporary PDF frames and modal overlays cannot expand
// the application root or change the height of the workspace.
export function AppViewport({children}:{children:React.ReactNode}){
 return <div data-elwan-viewport="v2" style={{position:'fixed',inset:0,display:'flex',flexDirection:'column',width:'100%',height:'100%',minWidth:0,minHeight:0,overflow:'hidden',backgroundColor:'#F7F2EE'}}>{children}</div>;
}
