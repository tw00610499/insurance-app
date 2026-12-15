import {NextRequest,NextResponse} from "next/server";
import {isAuthenticated} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
function parseCSV(text:string){
 const rows:string[][]=[];let row:string[]=[];let cell="";let quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell="";}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell="";}else cell+=c;}
 row.push(cell);if(row.some(x=>x.trim()))rows.push(row);return rows;
}
export async function POST(req:NextRequest){
 if(!await isAuthenticated())return NextResponse.json({error:"unauthorized"},{status:401});
 const form=await req.formData();const file=form.get("file");if(!(file instanceof File))return NextResponse.json({error:"請選擇 CSV 檔案"},{status:400});
 if(file.size>5*1024*1024)return NextResponse.json({error:"CSV 檔案不可超過 5 MB"},{status:413});
 const text=(await file.text()).replace(/^\uFEFF/,"");const rows=parseCSV(text);if(rows.length<2)return NextResponse.json({error:"CSV 沒有可匯入資料"},{status:400});
 const headers=rows[0].map(x=>x.trim());const index=(name:string)=>headers.indexOf(name);const get=(r:string[],name:string)=>{const i=index(name);return i>=0?(r[i]||"").trim():"";};
 const required=["客戶","保險公司","主要險種","起保日","到期日","保費"];const missing=required.filter(h=>index(h)<0);if(missing.length)return NextResponse.json({error:`缺少必要欄位：${missing.join("、")}`},{status:400});
 let imported=0,skipped=0;const errors:string[]=[];
 for(let n=1;n<rows.length;n++){const r=rows[n];try{
  const name=get(r,"客戶"),insurer=get(r,"保險公司"),productType=get(r,"主要險種"),start=new Date(get(r,"起保日")),end=new Date(get(r,"到期日")),premium=Number(get(r,"保費").replace(/,/g,""));
  if(!name||!insurer||!productType||isNaN(+start)||isNaN(+end)||end<=start||!Number.isFinite(premium)||premium<0)throw new Error("客戶、保險公司、險種、日期或保費格式錯誤");
  const phone=get(r,"電話");let customer=await prisma.customer.findFirst({where:{name,...(phone?{phone}:{})}});if(!customer)customer=await prisma.customer.create({data:{name,phone:phone||null}});
  const plate=get(r,"車牌").toUpperCase();let vehicle=plate?await prisma.vehicle.upsert({where:{plate},update:{customerId:customer.id},create:{plate,customerId:customer.id}}):null;
  const covers=get(r,"附加險種").split(/[、;；]/).map(x=>x.trim()).filter(Boolean);
  await prisma.policy.create({data:{customerId:customer.id,vehicleId:vehicle?.id,policyNo:get(r,"保單號碼")||null,insurer,productType,startDate:start,endDate:end,premium,coverages:{create:covers.map(item=>({item}))},status:"ACTIVE"}});imported++;
 }catch(e){skipped++;errors.push(`第 ${n+1} 列：${e instanceof Error?e.message:"資料錯誤"}`);}}
 return NextResponse.json({imported,skipped,errors:errors.slice(0,30)});
}
