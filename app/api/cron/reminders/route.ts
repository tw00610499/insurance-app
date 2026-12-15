import {NextRequest,NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {pushLineMessage} from "@/lib/line";
import {dayDiff,dateOnly} from "@/lib/date";
export async function GET(req:NextRequest) {
 const auth=req.headers.get("authorization");
 if(!process.env.CRON_SECRET || auth!==`Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({error:"unauthorized"},{status:401});
 const offsets=[30,14,7,3,1,0];
 const policies=await prisma.policy.findMany({where:{status:"ACTIVE",endDate:{gte:new Date(Date.now()-86400000),lte:new Date(Date.now()+31*86400000)}},include:{customer:true,vehicle:true}});
 const results:{policyId:string;days:number;status:string;error?:string}[]=[];
 for(const p of policies) {
  const days=dayDiff(p.endDate);
  if(!offsets.includes(days)) continue;
  const targetDate=new Date(p.endDate); targetDate.setHours(0,0,0,0);
  const exists=await prisma.reminderLog.findUnique({where:{policyId_daysBefore_targetDate:{policyId:p.id,daysBefore:days,targetDate}}});
  if(exists?.status==="SENT") continue;
  const message=`【產險續保提醒｜${days===0?"今日到期":`剩餘${days}天`}】\n客戶：${p.customer.name}\n險種：${p.productType}\n${p.vehicle?.plate?`車牌：${p.vehicle.plate}\n`:""}保險公司：${p.insurer}\n到期日：${dateOnly(p.endDate)}\n請登入產險管理系統追蹤續保。`;
  try {
   const response=await pushLineMessage(message);
   await prisma.reminderLog.upsert({where:{policyId_daysBefore_targetDate:{policyId:p.id,daysBefore:days,targetDate}},update:{status:"SENT",error:null},create:{policyId:p.id,daysBefore:days,targetDate,status:"SENT"}});
   results.push({policyId:p.id,days,status:"SENT"});
  } catch(e) {
   const err=e instanceof Error?e.message:"unknown error";
   await prisma.reminderLog.upsert({where:{policyId_daysBefore_targetDate:{policyId:p.id,daysBefore:days,targetDate}},update:{status:"FAILED",error:err},create:{policyId:p.id,daysBefore:days,targetDate,status:"FAILED",error:err}});
   results.push({policyId:p.id,days,status:"FAILED",error:err});
  }
 }
 return NextResponse.json({checked:policies.length,results});
}
