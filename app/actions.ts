"use server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSessionToken, SESSION_COOKIE, isAuthenticated } from "@/lib/auth";
import { cookies } from "next/headers";
import { randomInt } from "crypto";

export async function login(formData: FormData) {
  const u=String(formData.get("username")||""), p=String(formData.get("password")||"");
  if(u!==process.env.ADMIN_USERNAME || p!==process.env.ADMIN_PASSWORD) redirect("/login?error=1");
  const jar=await cookies(); jar.set(SESSION_COOKIE,createSessionToken(u),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/",maxAge:604800});
  redirect("/");
}
export async function logout() {
  const jar=await cookies(); jar.delete(SESSION_COOKIE); redirect("/login");
}
export async function createCustomer(formData:FormData) {
  if(!await isAuthenticated()) redirect("/login");
  const name=String(formData.get("name")||"").trim();
  if(!name) throw new Error("客戶姓名必填");
  const lineBindingCode=String(randomInt(100000,999999));
  await prisma.customer.create({data:{name,lineBindingCode,lineBindingExpiresAt:new Date(Date.now()+24*60*60*1000),phone:String(formData.get("phone")||"")||null,email:String(formData.get("email")||"")||null,address:String(formData.get("address")||"")||null,notes:String(formData.get("notes")||"")||null}});
  await prisma.auditLog.create({data:{action:"CREATE",entity:"Customer",detail:`新增客戶 ${name}`}});
  revalidatePath("/customers"); redirect("/customers");
}
export async function createPolicy(formData:FormData) {
  if(!await isAuthenticated()) redirect("/login");
  const customerId=String(formData.get("customerId")||"");
  const insurer=String(formData.get("insurer")||"").trim();
  const productType=String(formData.get("productType")||"").trim();
  const startDate=new Date(String(formData.get("startDate")));
  const endDate=new Date(String(formData.get("endDate")));
  if(!customerId||!insurer||!productType||isNaN(+startDate)||isNaN(+endDate)||endDate<=startDate) throw new Error("請完整填寫客戶、保險公司、險種及有效日期");
  const premium=Number(formData.get("premium")||0);
  if(premium<0) throw new Error("保費不可為負數");
  const coverageItems=formData.getAll("coverages").map(v=>String(v).trim()).filter(Boolean);
  const plate=String(formData.get("plate")||"").trim().toUpperCase();
  const vehicle=plate?await prisma.vehicle.upsert({where:{plate},update:{customerId,make:String(formData.get("make")||"")||undefined,model:String(formData.get("model")||"")||undefined,kind:String(formData.get("vehicleKind")||"汽車")},create:{plate,customerId,make:String(formData.get("make")||"")||null,model:String(formData.get("model")||"")||null,kind:String(formData.get("vehicleKind")||"汽車")}}):null;
  await prisma.policy.create({data:{customerId,vehicleId:vehicle?.id,coverages:{create:coverageItems.map(item=>({item}))},policyNo:String(formData.get("policyNo")||"")||null,insurer,productType,startDate,endDate,premium,insuredAmount:formData.get("insuredAmount")?Number(formData.get("insuredAmount")):undefined,coverageNotes:String(formData.get("coverageNotes")||"")||null,paymentStatus:String(formData.get("paymentStatus")||"未確認"),status:"ACTIVE"}});
  await prisma.auditLog.create({data:{action:"CREATE",entity:"Policy",detail:`新增保單 ${productType}`}});
  revalidatePath("/policies"); revalidatePath("/");
  redirect("/policies");
}
export async function createClaim(formData:FormData) {
  if(!await isAuthenticated()) redirect("/login");
  const customerId=String(formData.get("customerId")||"");
  const incidentType=String(formData.get("incidentType")||"").trim();
  const accidentAt=new Date(String(formData.get("accidentAt")));
  if(!customerId||!incidentType||isNaN(+accidentAt)) throw new Error("請填寫客戶、事故日期及事故類型");
  const caseNo=`CLM-${Date.now()}`;
  await prisma.claim.create({data:{caseNo,customerId,policyId:String(formData.get("policyId")||"")||null,accidentAt,incidentType,location:String(formData.get("location")||"")||null,description:String(formData.get("description")||"")||null,claimedAmount:formData.get("claimedAmount")?Number(formData.get("claimedAmount")):undefined}});
  await prisma.auditLog.create({data:{action:"CREATE",entity:"Claim",detail:`新增理賠案件 ${caseNo}`}});
  revalidatePath("/claims"); redirect("/claims");
}

export async function createLineBindingCode(formData:FormData) {
  if(!await isAuthenticated()) redirect("/login");
  const customerId=String(formData.get("customerId")||"");
  if(!customerId) throw new Error("缺少客戶資料");
  const lineBindingCode=String(randomInt(100000,999999));
  await prisma.customer.update({where:{id:customerId},data:{lineBindingCode,lineBindingExpiresAt:new Date(Date.now()+24*60*60*1000),lineUserId:null}});
  await prisma.auditLog.create({data:{action:"ROTATE_LINE_BINDING",entity:"Customer",entityId:customerId,detail:"重新產生 LINE 一次性綁定碼"}});
  revalidatePath("/customers");
}
