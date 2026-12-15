import {redirect} from "next/navigation";
import {isAuthenticated} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {Shell,Field} from "@/app/components";
import {createClaim} from "@/app/actions";
export const dynamic="force-dynamic";
export default async function Claims() {
 if(!await isAuthenticated()) redirect("/login");
 const [customers,policies,claims]=await Promise.all([prisma.customer.findMany({orderBy:{name:"asc"}}),prisma.policy.findMany({include:{customer:true},orderBy:{endDate:"desc"}}),prisma.claim.findMany({include:{customer:true,policy:true},orderBy:{accidentAt:"desc"}})]);
 return <Shell active="/claims"><div className="card"><h2>新增理賠案件</h2>{customers.length===0?<p>請先建立客戶。</p>:<form action={createClaim}><div className="formgrid"><div className="field"><label>客戶</label><select name="customerId">{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div><div className="field"><label>相關保單（可不選）</label><select name="policyId"><option value="">未指定</option>{policies.map(p=><option value={p.id} key={p.id}>{p.customer.name}｜{p.productType}｜{p.policyNo||"無保單號"}</option>)}</select></div><Field label="事故日期" name="accidentAt" type="datetime-local" required/><Field label="事故類型" name="incidentType" required/><Field label="事故地點" name="location"/><Field label="申請金額（元）" name="claimedAmount" type="number"/></div><div className="field"><label>事故經過／處理備註</label><textarea name="description" rows={3}/></div><button className="btn primary">建立案件</button></form>}</div><div className="card"><h2>理賠案件（{claims.length}）</h2><table className="table"><thead><tr><th>案件編號</th><th>客戶</th><th>事故日期</th><th>類型</th><th>申請金額</th><th>狀態</th></tr></thead><tbody>{claims.map(c=><tr key={c.id}><td>{c.caseNo}</td><td>{c.customer.name}</td><td>{c.accidentAt.toLocaleDateString("zh-TW")}</td><td>{c.incidentType}</td><td>{c.claimedAmount?Number(c.claimedAmount).toLocaleString("zh-TW"):"—"}</td><td>{c.status}</td></tr>)}</tbody></table></div></Shell>;
}
