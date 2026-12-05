import {fetchDiscobinchQueue} from './discobinch-drive-outbox.mjs';
export const DISCObinchScope='https://www.googleapis.com/auth/drive.file';
// The shell loads Google's SDKs and calls authorize() from the owner's tap.
// Config must be provisioned separately. No account data or tokens are persisted here.
export function createDiscobinchGoogleSetup({google,clientId,projectNumber,pickerKey,fileId,origin,fetcher}){
 const oauth=google?.accounts?.oauth2, picker=google?.picker;
 if(!oauth?.initTokenClient||!picker?.PickerBuilder||
    !/^[a-zA-Z0-9._-]+\.apps\.googleusercontent\.com$/.test(clientId||'')||
    !/^[0-9]{5,20}$/.test(projectNumber||'')||!/^AIza[A-Za-z0-9_-]{20,60}$/.test(pickerKey||'')||
    !/^[A-Za-z0-9_-]{12,128}$/.test(fileId||'')||
    origin!=='https://quentindumont70-bit.github.io')throw Error('Configuration Google de Discobinch incomplète.');
 let busy=false;
 function authorize(){
  if(busy)return Promise.reject(Error('Une autorisation est déjà ouverte.'));
  busy=true;
  return new Promise((resolve,reject)=>{
   let finished=false,reading=false,popup;
   const finish=(error,result)=>{
    if(finished)return;
    finished=true;busy=false;
    try{popup?.setVisible(false)}catch{}
    if(error)reject(error);else resolve(result);
   };
   const readSelection=async(result,token)=>{
    const action=result?.[picker.Response.ACTION];
    if(finished)return;
    if(action===picker.Action.CANCEL)return finish(Error('Autorisation annulée.'));
    if(action!==picker.Action.PICKED||reading)return;
    const docs=result?.[picker.Response.DOCUMENTS];
    if(!Array.isArray(docs)||docs.length!==1||docs[0]?.[picker.Document.ID]!==fileId)
     return finish(Error('Ce fichier n’est pas la file privée Discobinch.'));
    reading=true;
    try{finish(null,await fetchDiscobinchQueue({fileId,accessToken:token,fetcher}))}
    catch(e){finish(e)}
   };
   const onToken=result=>{
    if(finished)return;
    if(result?.error||typeof result?.access_token!=='string'||
       !oauth.hasGrantedAllScopes(result,DISCObinchScope))return finish(Error('Autorisation du fichier Drive non accordée.'));
    try{
     const token=result.access_token;
     const view=new picker.DocsView(picker.ViewId.DOCS);
     view.setMode(picker.DocsViewMode.LIST);view.setMimeTypes('application/json');
     popup=new picker.PickerBuilder().setOrigin(origin).setAppId(projectNumber).setDeveloperKey(pickerKey)
       .setOAuthToken(token).addView(view).setCallback(selection=>void readSelection(selection,token)).build();
     popup.setVisible(true);
    }catch{finish(Error('Sélecteur de fichier Google indisponible.'))}
   };
   try{
    oauth.initTokenClient({client_id:clientId,scope:DISCObinchScope,include_granted_scopes:false,callback:onToken,
      error_callback:()=>finish(Error('Fenêtre Google non ouverte ou fermée.'))}).requestAccessToken();
   }catch{finish(Error('Autorisation Google impossible.'))}
  });
 }
 return {authorize};
}
