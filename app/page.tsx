import {redirect} from "next/navigation";
import {isAuthenticated} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {Shell} from "@/app/components";
import {AssistantCommand} from "@/app/assistant-command";
import {dayDiff} from "@/lib/date";
export const dynamic="force-dynamic";
export default async function Home() {
 if(!await isAuthenticated()) redirect("/login");
 const [customers,policies,claims,allPolicies,openTasks]=await Promise.all([
  prisma.customer.count(),prisma.policy.count({where:{status:"ACTIVE"}}),prisma.claim.count({where:{status:{notIn:["CLOSED","PAID","REJECTED"]}}}),
  prisma.policy.findMany({where:{status:"ACTIVE"},include:{customer:true},orderBy:{endDate:"asc"},take:12}),
  prisma.assistantTask.findMany({where:{status:{in:["TODO","IN_PROGRESS"]}},orderBy:[{dueAt:"asc"},{createdAt:"desc"}],take:5})
 ]);
 const due=allPolicies.filter(p=>dayDiff(p.endDate)>=0&&dayDiff(p.endDate)<=30);
 return <Shell active="/"><div className="grid">{[["客戶總數",customers],["有效保單",policies],["30天內到期",due.length],["處理中理賠",claims]].map(([k,v])=><div className="card" key={String(k)}><div className="muted">{k}</div><div className="stat">{v}</div></div>)}</div><AssistantCommand/><section className="card"><div className="row"><h2>今天優先處理</h2><a className="btn" href="/tasks">全部待辦</a></div>{openTasks.length===0?<p className="muted">目前沒有待辦事項。</p>:<ul>{openTasks.map(t=><li key={t.id}>{t.title} {t.dueAt?`— ${t.dueAt.toLocaleString("zh-TW",{timeZone:"Asia/Taipei"})}`:""}</li>)}</ul>}</section><section className="card"><div className="row"><h2>近期到期保單</h2><a className="btn" href="/policies">保單管理</a></div>{due.length===0?<p className="muted">目前沒有30天內到期的有效保單。</p>:<table className="table"><thead><tr><th>客戶</th><th>險種</th><th>保險公司</th><th>到期日</th><th>剩餘天數</th></tr></thead><tbody>{due.map(p=><tr key={p.id}><td>{p.customer.name}</td><td>{p.productType}</td><td>{p.insurer}</td><td>{p.endDate.toLocaleDateString("zh-TW",{timeZone:"Asia/Taipei"})}</td><td><span className="badge">{dayDiff(p.endDate)}天</span></td></tr>)}</tbody></table>}</section><section className="card"><h2>AI 總管建置進度</h2><p>目前已加入語音／文字交辦與待辦清單入口。LINE 客戶查詢、AI 文件辨識、日曆同步及自動化提醒仍需完成外部服務設定後逐項啟用。</p></section></Shell>;
}
