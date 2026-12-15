import {redirect} from "next/navigation";
import {isAuthenticated} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {Shell} from "@/app/components";
import {dayDiff} from "@/lib/date";
export const dynamic="force-dynamic";
export default async function Renewals() {
 if(!await isAuthenticated()) redirect("/login");
 const rows=await prisma.policy.findMany({where:{status:"ACTIVE"},include:{customer:true},orderBy:{endDate:"asc"}});
 const due=rows.filter(p=>dayDiff(p.endDate)>=0&&dayDiff(p.endDate)<=60);
 return <Shell active="/renewals"><div className="card"><h2>60天內續保追蹤</h2><p className="muted">此頁先列出即將到期保單；正式續保狀態可於資料庫管理擴充。</p><table className="table"><thead><tr><th>客戶</th><th>險種</th><th>到期日</th><th>剩餘天數</th><th>追蹤狀態</th></tr></thead><tbody>{due.map(p=><tr key={p.id}><td>{p.customer.name}</td><td>{p.productType}</td><td>{p.endDate.toLocaleDateString("zh-TW",{timeZone:"Asia/Taipei"})}</td><td>{dayDiff(p.endDate)}</td><td>{p.renewalStatus}</td></tr>)}</tbody></table>{due.length===0&&<p>目前沒有60天內到期保單。</p>}</div></Shell>;
}
