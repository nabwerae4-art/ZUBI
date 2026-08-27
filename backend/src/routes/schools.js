import {Router} from 'express'; import {prisma} from '../db.js'; import {hash} from '../auth.js'; const r=Router();
r.get('/',async(req,res)=>res.json(await prisma.school.findMany({include:{_count:{select:{students:true,users:true}}},orderBy:{createdAt:'desc'}})));
r.patch('/:id/block',async(req,res)=>res.json(await prisma.school.update({where:{id:req.params.id},data:{isBlocked:Boolean(req.body.blocked)}})));
r.delete('/:id',async(req,res)=>{await prisma.school.delete({where:{id:req.params.id}});res.json({ok:true})});
r.post('/:id/users',async(req,res)=>{const {username,password,fullName,role}=req.body; if(!['SCHOOL_ADMIN','TEACHER','CLASS_TEACHER'].includes(role))return res.status(400).json({error:'Invalid role'}); const u=await prisma.user.create({data:{schoolId:req.params.id,username,uniqueKey:username,passwordHash:await hash(password),fullName,role}});res.status(201).json(u)});
export default r;
