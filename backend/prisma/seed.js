import 'dotenv/config'; import {prisma} from '../src/db.js'; import {hash} from '../src/auth.js';
const h=await hash('ChangeMe#2026'); await prisma.superAdmin.upsert({where:{username:'Admin'},update:{},create:{username:'Admin',passwordHash:h}}); console.log('Super admin created: Admin / ChangeMe#2026'); await prisma.$disconnect();
