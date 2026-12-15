import Link from "next/link";
import {logout} from "@/app/actions";
export function Shell({children,active}:{children:React.ReactNode;active:string}) {
 const links=[["/","AI總管"],["/tasks","待辦行程"],["/customers","客戶"],["/policies","保單"],["/claims","理賠"],["/renewals","續保"],["/settings","LINE設定"]];
 return <main className="shell"><header className="top"><div className="row"><div><h1>AI 業務總管</h1><div style={{color:"#d4e2ee"}}>客戶・保單・續保・理賠・行程・私人助理</div></div><form action={logout}><button className="btn">登出</button></form></div></header><nav className="nav">{links.map(([href,label])=><Link className={active===href?"active":""} href={href} key={href}>{label}</Link>)}</nav>{children}<p className="muted">個人管理版｜請勿將完整個資或理賠文件貼入 LINE 群組。</p></main>;
}
export function Field({label,name,type="text",required=false,placeholder}:{label:string;name:string;type?:string;required?:boolean;placeholder?:string}) {
 return <div className="field"><label>{label}</label><input name={name} type={type} required={required} placeholder={placeholder}/></div>;
}
