import {NextRequest,NextResponse} from "next/server";
import {verifyLineSignature} from "@/lib/line";
import {prisma} from "@/lib/prisma";
import {dateOnly} from "@/lib/date";

async function reply(replyToken:string,text:string,accessToken:string){
 await fetch("https://api.line.me/v2/bot/message/reply",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${accessToken}`},body:JSON.stringify({replyToken,messages:[{type:"text",text:text.slice(0,4900)}]})});
}
export async function POST(req:NextRequest) {
 const raw=await req.text();
 if(!verifyLineSignature(raw,req.headers.get("x-line-signature"))) return NextResponse.json({error:"invalid signature"},{status:401});
 const body=JSON.parse(raw); const access=process.env.LINE_CHANNEL_ACCESS_TOKEN;
 for(const event of body.events||[]) {
  const source=event.source;
  if(source?.type==="group" && source.groupId) await prisma.lineGroup.upsert({where:{groupId:source.groupId},update:{enabled:true},create:{groupId:source.groupId,groupName:"LINE 管理群組"}});
  if(event.type!=="message" || event.message?.type!=="text" || !access || !event.replyToken) continue;
  const cmd=String(event.message.text||"").trim();
  if(source?.type==="user" && source.userId){
   if(cmd.startsWith("綁定 ")){
    const code=cmd.slice(3).trim();
    if(!/^\d{6}$/.test(code)){await reply(event.replyToken,"請輸入「綁定 六位數字」完成驗證。",access);continue;}
    const customer=await prisma.customer.findFirst({where:{lineBindingCode:code,lineBindingExpiresAt:{gt:new Date()}}});
    if(!customer){await reply(event.replyToken,"綁定碼無效或已使用，請聯絡保險服務人員重新取得綁定碼。",access);continue;}
    await prisma.customer.update({where:{id:customer.id},data:{lineUserId:source.userId,lineBindingCode:null,lineBindingExpiresAt:null}});
    await reply(event.replyToken,`您好 ${customer.name}，LINE 綁定成功。您可以輸入「我的保單」或「到期日」查詢個人保單。`,access); continue;
   }
   if(["我的保單","到期日","我的到期日"].includes(cmd)){
    const customer=await prisma.customer.findUnique({where:{lineUserId:source.userId},include:{policies:{where:{status:"ACTIVE"},orderBy:{endDate:"asc"},include:{vehicle:true}}}});
    if(!customer){await reply(event.replyToken,"尚未完成帳戶綁定。請向保險服務人員索取綁定碼，再輸入「綁定 六位數字」。",access);continue;}
    const rows=customer.policies;
    const answer=rows.length?`您好 ${customer.name}，以下是您的有效保單：\n`+rows.map(p=>`• ${p.productType}｜${p.vehicle?.plate||"未登記車牌"}｜到期 ${dateOnly(p.endDate)}`).join("\n"):"目前查無有效保單，若資料有誤請聯絡服務人員。";
    await reply(event.replyToken,answer,access); continue;
   }
   if(cmd==="解除綁定"){await prisma.customer.updateMany({where:{lineUserId:source.userId},data:{lineUserId:null}});await reply(event.replyToken,"已收到解除綁定要求；如需重新查詢，請聯絡服務人員。",access);continue;}
  }
  if(source?.type==="group") {
   let response="";
   if(cmd==="今日到期"||cmd==="本月到期"||cmd==="待續保"){
    const now=new Date();const start=new Date(now.getFullYear(),now.getMonth(),now.getDate());const end=cmd==="今日到期"?new Date(start.getTime()+86400000):new Date(now.getFullYear(),now.getMonth()+1,1);
    const policies=await prisma.policy.findMany({where:{status:"ACTIVE",endDate:{gte:start,lt:end}},include:{customer:true,vehicle:true},orderBy:{endDate:"asc"},take:30});
    const list=cmd==="待續保"?policies.filter(p=>p.renewalStatus!=="RENEWED"):policies;
    response=list.length?`${cmd}（${list.length}件）\n`+list.map(p=>`${p.customer.name}｜${p.vehicle?.plate||p.productType}｜${dateOnly(p.endDate)}`).join("\n"):"目前沒有符合的保單";
   } else if(cmd==="理賠中"){const n=await prisma.claim.count({where:{status:{notIn:["CLOSED","PAID","REJECTED"]}}});response=`目前處理中理賠案件：${n} 件`;}
   else if(cmd==="本月統計"){const now=new Date();const start=new Date(now.getFullYear(),now.getMonth(),1);const end=new Date(now.getFullYear(),now.getMonth()+1,1);const [count,sum]=await Promise.all([prisma.policy.count({where:{createdAt:{gte:start,lt:end}}}),prisma.policy.aggregate({where:{createdAt:{gte:start,lt:end}},_sum:{premium:true}})]);response=`本月新增保單：${count} 件\n保費合計：NT$${Number(sum._sum.premium||0).toLocaleString("zh-TW")}`;}
   if(response) await reply(event.replyToken,response,access);
  }
 }
 return NextResponse.json({ok:true});
}
