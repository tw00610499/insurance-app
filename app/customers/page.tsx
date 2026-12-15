import {redirect} from "next/navigation";
import {isAuthenticated} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {Shell,Field} from "@/app/components";
import {createCustomer,createLineBindingCode} from "@/app/actions";
export const dynamic="force-dynamic";
export default async function Customers() {
 if(!await isAuthenticated()) redirect("/login");
 const rows=await prisma.customer.findMany({include:{_count:{select:{policies:true,claims:true}}},orderBy:{createdAt:"desc"}});
 return <Shell active="/customers"><div className="card"><h2>新增客戶</h2><p className="muted">新增客戶後會產生一次性 LINE 綁定碼，有效 24 小時。請先核實客戶身分，再透過私人訊息交付；客戶加入官方帳號後輸入「綁定 六位數字」即可查詢自己的保單。</p><form action={createCustomer}><div className="formgrid"><Field label="客戶姓名" name="name" required/><Field label="聯絡電話" name="phone"/><Field label="電子郵件" name="email"/><Field label="地址" name="address"/></div><div className="field"><label>備註</label><textarea name="notes" rows={2}/></div><button className="btn primary">儲存客戶</button></form></div><div className="card"><h2>客戶清單（{rows.length}）</h2><table className="table"><thead><tr><th>姓名</th><th>電話</th><th>保單數</th><th>理賠案件</th><th>LINE 綁定狀態／綁定碼</th></tr></thead><tbody>{rows.map(c=><tr key={c.id}><td>{c.name}</td><td>{c.phone||"—"}</td><td>{c._count.policies}</td><td>{c._count.claims}</td><td>{c.lineUserId?"已綁定":<><span>{c.lineBindingCode||"未產生"}</span><form action={createLineBindingCode} style={{display:"inline",marginLeft:8}}><input type="hidden" name="customerId" value={c.id}/><button className="btn">產生／重設</button></form></>}</td></tr>)}</tbody></table></div></Shell>;
}
