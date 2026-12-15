import {PrismaClient} from "@prisma/client";
const prisma=new PrismaClient();
async function main(){
 const c=await prisma.customer.upsert({where:{id:"demo-customer"},update:{},create:{id:"demo-customer",name:"示範客戶王先生",phone:"0912000000"}});
 await prisma.policy.create({data:{customerId:c.id,insurer:"示範產險公司",productType:"汽車第三人責任險",policyNo:"DEMO-0001",startDate:new Date("2026-01-01"),endDate:new Date("2027-01-01"),premium:6800,coverageNotes:"示範資料，請勿作為真實保單依據。"}});
}
main().finally(()=>prisma.$disconnect());
