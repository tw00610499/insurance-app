import {login} from "@/app/actions";
export default function Login({searchParams}:{searchParams:Promise<{error?:string}>}) {
 return <main className="shell" style={{maxWidth:460,paddingTop:90}}><div className="top"><h1>產險客戶管理系統</h1><div>個人專用管理後台</div></div><div className="card"><h2>管理者登入</h2>{/* error display is intentionally generic */}<form action={login}><div className="field"><label>帳號</label><input name="username" required autoComplete="username"/></div><div className="field"><label>密碼</label><input name="password" type="password" required autoComplete="current-password"/></div><button className="btn primary">登入</button></form><p className="muted">請使用部署時設定的管理者帳密。</p></div></main>;
}
