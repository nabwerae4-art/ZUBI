import jwt from 'jsonwebtoken'; import bcrypt from 'bcryptjs';
export const hash=p=>bcrypt.hash(p,12); export const compare=(p,h)=>bcrypt.compare(p,h);
export const sign=u=>jwt.sign({id:u.id,role:u.role,schoolId:u.schoolId||null},process.env.JWT_SECRET,{expiresIn:'8h'});
export function auth(req,res,next){const h=req.headers.authorization||''; if(!h.startsWith('Bearer ')) return res.status(401).json({error:'Authentication required'}); try{req.user=jwt.verify(h.slice(7),process.env.JWT_SECRET);next()}catch{return res.status(401).json({error:'Invalid or expired token'})}}
export const roles=(...allowed)=>(req,res,next)=>allowed.includes(req.user.role)?next():res.status(403).json({error:'Permission denied'});
export function schoolBlock(req,res,next){ if(req.user.role==='SUPER_ADMIN') return next(); if(req.user.schoolId) return next(); return res.status(403).json({error:'School context required'}); }
