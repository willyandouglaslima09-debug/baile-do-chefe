import{get,set}from"idb-keyval";import{sb}from"./supabase";
export type G={invite_token:string;full_name:string;checked_in:boolean;checked_in_at:string|null;is_blocked:boolean};
export type Q={token:string;at:string;manual?:boolean};
export const loadGuests=async():Promise<G[]>=>(await get("guests"))??[];
export const saveGuests=(g:G[])=>set("guests",g);
export const loadQueue=async():Promise<Q[]>=>(await get("queue"))??[];
export const saveQueue=(q:Q[])=>set("queue",q);
/** Envia a fila e depois baixa a lista atualizada (traz check-ins feitos em outros celulares). */
export async function sync():Promise<{pending:number;ok:boolean}>{
 try{
  let q=await loadQueue();
  for(const it of [...q]){
   const{error}=await sb.rpc("checkin",{p_token:it.token,p_at:it.at,p_manual:!!it.manual});
   if(error)throw error;q=q.filter(x=>x!==it);await saveQueue(q)}
  const{data,error}=await sb.rpc("staff_list");if(error)throw error;
  const pend=new Set((await loadQueue()).map(x=>x.token));
  await saveGuests((data as G[]).map(g=>pend.has(g.invite_token)?{...g,checked_in:true}:g));
  return{pending:q.length,ok:true}
 }catch{return{pending:(await loadQueue()).length,ok:false}}}
