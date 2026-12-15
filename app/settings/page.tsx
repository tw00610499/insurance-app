import {redirect} from "next/navigation";
import {isAuthenticated} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {Shell} from "@/app/components";
export const dynamic="force-dynamic";
export default async function Settings() {
 if(!await isAuthenticated()) redirect("/login");
 const groups=await prisma.lineGroup.findMany({orderBy:{createdAt:"desc"}});
 return <Shell active="/settings"><div className="card"><h2>LINE 群組串接</h2><p>將現有 LINE 官方帳號對應的 Messaging API Bot 邀請進你新建立的私人管理群組。群組內請只放你本人及必要管理者。</p><ol><li>LINE Developers Console 開啟 Messaging API Channel。</li><li>開啟 Allow bot to join group chats。</li><li>建立私人 LINE 群組，將官方帳號加入。</li><li>設定本系統的 LINE_CHANNEL_ACCESS_TOKEN 與 LINE_CHANNEL_SECRET。</li><li>Webhook URL 設為：<code>{process.env.APP_URL||"你的部署網址"}/api/line/webhook</code></li><li>在群組發送一則訊息，系統會自動記錄 groupId。</li></ol><h3>目前已偵測群組</h3>{groups.length===0?<p className="muted">尚未收到群組事件。請先完成邀請並在群組發送訊息。</p>:groups.map(g=><p key={g.id}>{g.groupName||"LINE 管理群組"}｜{g.groupId.slice(0,12)}…｜{g.enabled?"啟用":"停用"}</p>)}</div><div className="card"><h2>客戶 LINE 一對一查詢</h2><p>客戶先在客戶資料頁取得專屬六位數綁定碼，再主動加入官方帳號並傳送「綁定 123456」。綁定後可傳送「我的保單」或「到期日」查詢自己名下的有效保單。綁定碼使用一次後即失效，解除綁定可傳送「解除綁定」。</p><p className="muted">系統只依 LINE userId 對應單一客戶，不在多人群組回覆個人保單資料。</p></div><div className="dangerbox"><b>安全提醒</b><p>請勿將 Channel Access Token、Channel Secret 或 CRON_SECRET 貼在網頁或群組。只放在主機環境變數。此版本僅支援單一主要管理群組。</p></div></Shell>;
}
