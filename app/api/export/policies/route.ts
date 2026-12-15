import {NextResponse} from "next/server";
import {isAuthenticated} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
export async function GET(){
 if(!await isAuthenticated()) return NextResponse.json({error:"unauthorized"},{status:401});
 const rows=await prisma.policy.findMany({include:{customer:true,vehicle:true,coverages:true},orderBy:{endDate:"asc"}});
 const q=(v:unknown)=>`"${String(v??"").replace(/"/g,'""')}"`;
 const lines=[["客戶","電話","保單號碼","保險公司","主要險種","附加險種","車牌","起保日","到期日","保費","保單狀態","續保狀態"],...rows.map(p=>[p.customer.name,p.customer.phone,p.policyNo,p.insurer,p.productType,p.coverages.map(c=>c.item).join("、"),p.vehicle?.plate,p.startDate.toISOString().slice(0,10),p.endDate.toISOString().slice(0,10),p.premium,p.status,p.renewalStatus])].map(row=>row.map(q).join(",")).join("\r\n");
 return new NextResponse("\uFEFF"+lines,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=policies.csv","Cache-Control":"no-store"}});
}
