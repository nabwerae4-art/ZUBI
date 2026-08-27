import {Router} from 'express'; import multer from 'multer'; import XLSX from 'xlsx'; import {prisma} from '../db.js'; import {roles,hash} from '../auth.js'; import {gradePercentage} from '../services/grading.js';
const r=Router(); const upload=multer({storage:multer.memoryStorage()});
const own=async(model,id,schoolId)=>prisma[model].findFirst({where:{id,schoolId}});
function allowedTeacher(user,allocs){return user.role==='SCHOOL_ADMIN'||user.role==='CLASS_TEACHER'||allocs.some(a=>a.teacherId===user.id)}
r.get('/teachers',roles('SCHOOL_ADMIN'),async(req,res)=>res.json(await prisma.user.findMany({where:{schoolId:req.user.schoolId,role:{in:['TEACHER','CLASS_TEACHER','SCHOOL_ADMIN']},active:true},select:{id:true,username:true,fullName:true,role:true}})));
r.post('/teachers',roles('SCHOOL_ADMIN'),async(req,res)=>{const {username,password,fullName,role='TEACHER'}=req.body;if(!username||!password||!fullName)return res.status(400).json({error:'Missing teacher details'});const u=await prisma.user.create({data:{schoolId:req.user.schoolId,username,uniqueKey:username,passwordHash:await hash(password),fullName,role}});res.status(201).json({id:u.id,username:u.username,fullName:u.fullName,role:u.role})});
r.get('/allocations',roles('SCHOOL_ADMIN','TEACHER','CLASS_TEACHER'),async(req,res)=>res.json(await prisma.teacherAllocation.findMany({where:{schoolId:req.user.schoolId,...(req.user.role==='TEACHER'||req.user.role==='CLASS_TEACHER'?{teacherId:req.user.id}:{})},include:{teacher:true,grade:true,stream:true,subject:true}})));
r.post('/allocations',roles('SCHOOL_ADMIN'),async(req,res)=>{const {teacherId,gradeId,streamId,subjectId}=req.body;for(const [m,id] of [['user',teacherId],['grade',gradeId],['subject',subjectId]])if(!await own(m,id,req.user.schoolId))return res.status(400).json({error:`Invalid ${m}`});if(streamId&&!await own('stream',streamId,req.user.schoolId))return res.status(400).json({error:'Invalid stream'});res.status(201).json(await prisma.teacherAllocation.create({data:{schoolId:req.user.schoolId,teacherId,gradeId,streamId:streamId||null,subjectId}}))});
r.post('/class-teachers',roles('SCHOOL_ADMIN'),async(req,res)=>{const {teacherId,gradeId,streamId}=req.body;res.status(201).json(await prisma.classTeacherAllocation.upsert({where:{gradeId_streamId:{gradeId,streamId}},update:{teacherId,schoolId:req.user.schoolId},create:{schoolId:req.user.schoolId,teacherId,gradeId,streamId}}))});
r.get('/class-teachers',async(req,res)=>res.json(await prisma.classTeacherAllocation.findMany({where:{schoolId:req.user.schoolId},include:{teacher:true,grade:true,stream:true}})));
r.put('/students/:id',roles('SCHOOL_ADMIN','CLASS_TEACHER'),async(req,res)=>{const st=await own('student',req.params.id,req.user.schoolId);if(!st)return res.status(404).json({error:'Student not found'});if(req.user.role==='CLASS_TEACHER'){const a=await prisma.classTeacherAllocation.findFirst({where:{schoolId:req.user.schoolId,teacherId:req.user.id,gradeId:st.gradeId,streamId:st.streamId}});if(!a)return res.status(403).json({error:'Not your class'});}const {firstName,lastName,gender,gradeId,streamId,admissionNo}=req.body;res.json(await prisma.student.update({where:{id:st.id},data:{firstName,lastName,gender,gradeId,streamId,admissionNo}}))});
r.post('/marks/bulk',roles('SCHOOL_ADMIN','TEACHER','CLASS_TEACHER'),async(req,res)=>{const {examId,subjectId,marksOutOf=100,entries=[]}=req.body;const exam=await own('exam',examId,req.user.schoolId),subject=await own('subject',subjectId,req.user.schoolId);if(!exam||!subject)return res.status(400).json({error:'Invalid exam or subject'});const allocs=await prisma.teacherAllocation.findMany({where:{schoolId:req.user.schoolId,teacherId:req.user.id,subjectId}});if(req.user.role==='TEACHER'&&!allowedTeacher(req.user,allocs))return res.status(403).json({error:'Subject not allocated to you'});const saved=[];for(const e of entries){const st=await own('student',e.studentId,req.user.schoolId);if(!st)continue;const raw=e.rawMark===''||e.rawMark==null?null:Number(e.rawMark);if(raw!=null&&(raw<0||raw>Number(marksOutOf)))continue;const pct=raw==null?null:Number((raw/Number(marksOutOf)*100).toFixed(2));const g=gradePercentage(pct);saved.push(await prisma.mark.upsert({where:{studentId_subjectId_examId:{studentId:e.studentId,subjectId,examId}},update:{rawMark:raw,marksOutOf:Number(marksOutOf),percentage:pct,grade:g.grade,points:g.points,status:raw==null?'PENDING':'ENTERED',comment:e.comment||null,updatedBy:req.user.id},create:{schoolId:req.user.schoolId,studentId:e.studentId,subjectId,examId,rawMark:raw,marksOutOf:Number(marksOutOf),percentage:pct,grade:g.grade,points:g.points,status:raw==null?'PENDING':'ENTERED',comment:e.comment||null,enteredBy:req.user.id}}))}res.json({saved:saved.length,marks:saved})});

r.post('/marks/import',roles('SCHOOL_ADMIN','TEACHER','CLASS_TEACHER'),upload.single('file'),async(req,res)=>{try{if(!req.file)return res.status(400).json({error:'Excel file required'});const wb=XLSX.read(req.file.buffer,{type:'buffer'});const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});const {examId,subjectId,marksOutOf=100}=req.body;if(!await own('exam',examId,req.user.schoolId)||!await own('subject',subjectId,req.user.schoolId))return res.status(400).json({error:'Valid examId and subjectId are required'});let count=0;for(const row of rows){const admission=String(row.Admission||row.admissionNo||row['Admission No']||'').trim();if(!admission)continue;const st=await prisma.student.findFirst({where:{schoolId:req.user.schoolId,admissionNo:admission}});if(!st)continue;const raw=row.Mark??row.mark??row.Marks??row.Score??'';const n=raw===''?null:Number(raw);if(n!=null&&(n<0||n>Number(marksOutOf)))continue;const pct=n==null?null:Number((n/Number(marksOutOf)*100).toFixed(2));const g=gradePercentage(pct);await prisma.mark.upsert({where:{studentId_subjectId_examId:{studentId:st.id,subjectId,examId}},update:{rawMark:n,marksOutOf:Number(marksOutOf),percentage:pct,grade:g.grade,points:g.points,status:n==null?'PENDING':'ENTERED',updatedBy:req.user.id},create:{schoolId:req.user.schoolId,studentId:st.id,subjectId,examId,rawMark:n,marksOutOf:Number(marksOutOf),percentage:pct,grade:g.grade,points:g.points,status:n==null?'PENDING':'ENTERED',enteredBy:req.user.id}});count++}res.json({imported:count})}catch(e){res.status(400).json({error:'Could not read Excel file',detail:e.message})}});
r.get('/marks/edit',async(req,res)=>{const {gradeId,streamId,subjectId,examId}=req.query;const students=await prisma.student.findMany({where:{schoolId:req.user.schoolId,gradeId,...(streamId?{streamId}:{})},orderBy:{lastName:'asc'}});const marks=await prisma.mark.findMany({where:{schoolId:req.user.schoolId,subjectId,examId,studentId:{in:students.map(x=>x.id)}}});const m=new Map(marks.map(x=>[x.studentId,x]));res.json({students:students.map(s=>({...s,mark:m.get(s.id)||null}))})});
r.get('/reports/student/:id',async(req,res)=>{const st=await prisma.student.findFirst({where:{id:req.params.id,schoolId:req.user.schoolId},include:{grade:true,stream:true}});if(!st)return res.status(404).json({error:'Student not found'});const exams=await prisma.exam.findMany({where:{schoolId:req.user.schoolId},include:{term:true,academicYear:true},orderBy:{id:'desc'}});const marks=await prisma.mark.findMany({where:{schoolId:req.user.schoolId,studentId:st.id},include:{subject:true,exam:{include:{term:true,academicYear:true}}}});res.json({student:st,exams,marks})});
r.get('/analysis/subjects',async(req,res)=>{const {gradeId,examId}=req.query;const students=await prisma.student.findMany({where:{schoolId:req.user.schoolId,gradeId}});const marks=await prisma.mark.findMany({where:{schoolId:req.user.schoolId,examId,studentId:{in:students.map(s=>s.id)}},include:{subject:true}});const map={};marks.forEach(m=>{if(m.percentage!=null)(map[m.subjectId]??={subject:m.subject,vals:[]}).vals.push(m.percentage)});res.json(Object.values(map).map(x=>({...x,average:x.vals.reduce((a,b)=>a+b,0)/x.vals.length})).sort((a,b)=>b.average-a.average))});
// Stage 4: fully automatic workbook recognition (grade, stream, subject, exam, term and year).
r.post('/marks/import-smart',roles('SCHOOL_ADMIN','TEACHER','CLASS_TEACHER'),upload.single('file'),async(req,res)=>{try{
 if(!req.file)return res.status(400).json({error:'Excel file required'});
 const wb=XLSX.read(req.file.buffer,{type:'buffer'}), sheet=wb.Sheets[wb.SheetNames[0]], rows=XLSX.utils.sheet_to_json(sheet,{defval:''});
 if(!rows.length)return res.status(400).json({error:'Workbook is empty'});
 const headers=Object.keys(rows[0]); const norm=x=>String(x??'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const find=(names)=>{const ns=names.map(norm);return headers.find(h=>ns.includes(norm(h)))||null};
 const adm=find(['Admission','Admission No','Admission Number','Adm No','Student ID','StudentId']);
 const nameCol=find(['Student','Student Name','Name','Full Name']); const gradeCol=find(['Grade','Class']); const streamCol=find(['Stream']);
 const subjectCol=find(['Subject','Learning Area']); const examCol=find(['Exam','Exam Type','Assessment']); const termCol=find(['Term']); const yearCol=find(['Year','Academic Year']);
 const markCol=find(['Mark','Marks','Score','Raw Mark','Raw Marks','Percentage']); const outCol=find(['Out Of','Marks Out Of','Max Mark','Maximum']);
 if(!markCol)return res.status(400).json({error:'Could not identify a marks column'});
 let imported=0,skipped=0,detected={grade:null,stream:null,subject:null,exam:null,term:null,year:null};
 const cache={}; const one=v=>String(v??'').trim();
 const uniqueVals=(col)=>[...new Set(rows.map(r=>one(col?r[col]:'' )).filter(Boolean))];
 const schoolId=req.user.schoolId;
 for(const row of rows){
   let student=null;
   if(adm) student=await prisma.student.findFirst({where:{schoolId,admissionNo:one(row[adm])}});
   if(!student&&nameCol){const parts=one(row[nameCol]).split(/\s+/); if(parts.length>=2)student=await prisma.student.findFirst({where:{schoolId,firstName:{equals:parts[0],mode:'insensitive'},lastName:{equals:parts.slice(1).join(' '),mode:'insensitive'}}});}
   if(!student){skipped++;continue;}
   const gradeName=gradeCol?one(row[gradeCol]):''; const streamName=streamCol?one(row[streamCol]):''; const subjectName=subjectCol?one(row[subjectCol]):''; const examName=examCol?one(row[examCol]):''; const termName=termCol?one(row[termCol]):''; const year=yearCol?Number(row[yearCol]):null;
   if(!gradeName&&student.gradeId) detected.grade=detected.grade||'from student';
   const grade=gradeName?await prisma.grade.findFirst({where:{schoolId,name:{equals:gradeName,mode:'insensitive'}}}):null;
   if(gradeName&&!grade){skipped++;continue;}
   if(grade&&student.gradeId!==grade.id){skipped++;continue;}
   const stream=streamName?await prisma.stream.findFirst({where:{schoolId,name:{equals:streamName,mode:'insensitive'},gradeId:grade?.id||student.gradeId}}):null;
   if(streamName&&!stream){skipped++;continue;}
   if(stream&&student.streamId!==stream.id){skipped++;continue;}
   const subject=subjectName?await prisma.subject.findFirst({where:{schoolId,OR:[{name:{equals:subjectName,mode:'insensitive'}},{code:{equals:subjectName,mode:'insensitive'}}]}}):null;
   if(!subject){skipped++;continue;}
   let exam=null;
   if(examName){const where={schoolId,name:{equals:examName,mode:'insensitive'}}; if(year)where.academicYear={year}; if(termName)where.term={name:{equals:termName,mode:'insensitive'}}; exam=await prisma.exam.findFirst({where,include:{term:true,academicYear:true}});}
   if(!exam){skipped++;continue;}
   const raw=one(row[markCol])===''?null:Number(row[markCol]); const outOf=outCol&&one(row[outCol])!==''?Number(row[outCol]):100;
   if(raw!=null&&(!Number.isFinite(raw)||raw<0||raw>outOf)){skipped++;continue;}
   const pct=raw==null?null:Number((raw/outOf*100).toFixed(2)); const g=gradePercentage(pct);
   await prisma.mark.upsert({where:{studentId_subjectId_examId:{studentId:student.id,subjectId:subject.id,examId:exam.id}},update:{schoolId,rawMark:raw,marksOutOf:outOf,percentage:pct,grade:g.grade,points:g.points,status:raw==null?'PENDING':'ENTERED',updatedBy:req.user.id},create:{schoolId,studentId:student.id,subjectId:subject.id,examId:exam.id,rawMark:raw,marksOutOf:outOf,percentage:pct,grade:g.grade,points:g.points,status:raw==null?'PENDING':'ENTERED',enteredBy:req.user.id}});
   detected={grade:gradeName||detected.grade,stream:streamName||detected.stream,subject:subjectName||detected.subject,exam:examName||detected.exam,term:termName||detected.term,year:year||detected.year}; imported++;
 }
 res.json({imported,skipped,detected});
}catch(e){res.status(400).json({error:'Smart import failed',detail:e.message})}});

r.get('/reports/student/:id/full',async(req,res)=>{const st=await prisma.student.findFirst({where:{id:req.params.id,schoolId:req.user.schoolId},include:{grade:true,stream:true}});if(!st)return res.status(404).json({error:'Student not found'});const ct=await prisma.classTeacherAllocation.findFirst({where:{schoolId:req.user.schoolId,gradeId:st.gradeId,streamId:st.streamId},include:{teacher:true}});const marks=await prisma.mark.findMany({where:{schoolId:req.user.schoolId,studentId:st.id},include:{subject:true,exam:{include:{term:true,academicYear:true}}},orderBy:{examId:'desc'}});res.json({student:st,classTeacher:ct?.teacher||null,marks})});

r.get('/reports/class/:gradeId/:examId',async(req,res)=>{const {gradeId,examId}=req.params;const students=await prisma.student.findMany({where:{schoolId:req.user.schoolId,gradeId},include:{grade:true,stream:true},orderBy:{lastName:'asc'}});const subjects=await prisma.subject.findMany({where:{schoolId:req.user.schoolId,active:true},orderBy:{name:'asc'}});const marks=await prisma.mark.findMany({where:{schoolId:req.user.schoolId,examId,studentId:{in:students.map(s=>s.id)}},include:{subject:true}});const map=new Map(marks.map(m=>[m.studentId+'|'+m.subjectId,m]));let rows=students.map(s=>{const vals=subjects.map(x=>map.get(s.id+'|'+x.id)?.percentage).filter(v=>v!=null);return {...s,average:vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null,marks:Object.fromEntries(subjects.map(x=>[x.id,map.get(s.id+'|'+x.id)||null]))}});const ranked=rows.filter(x=>x.average!=null).sort((a,b)=>b.average-a.average);let last=null,pos=0;ranked.forEach((x,i)=>{if(x.average!==last)pos=i+1;rows.find(r=>r.id===x.id).position=pos;last=x.average});res.json({subjects,rows});});

r.get('/exports/subject/:subjectId/:examId',async(req,res)=>{const {subjectId,examId}=req.params;const subject=await own('subject',subjectId,req.user.schoolId);const exam=await own('exam',examId,req.user.schoolId);if(!subject||!exam)return res.status(404).json({error:'Subject or exam not found'});const students=await prisma.student.findMany({where:{schoolId:req.user.schoolId,active:true},include:{grade:true,stream:true},orderBy:{lastName:'asc'}});const marks=await prisma.mark.findMany({where:{schoolId:req.user.schoolId,subjectId,examId}});const map=new Map(marks.map(m=>[m.studentId,m]));res.json({subject,exam,rows:students.map(s=>({admissionNo:s.admissionNo,student:`${s.firstName} ${s.lastName}`,grade:s.grade.name,stream:s.stream.name,mark:map.get(s.id)?.rawMark??'',percentage:map.get(s.id)?.percentage??'',gradeResult:map.get(s.id)?.grade??'',status:map.get(s.id)?.status??'PENDING'}))});});

r.get('/audit-logs',roles('SCHOOL_ADMIN'),async(req,res)=>res.json(await prisma.auditLog.findMany({where:{schoolId:req.user.schoolId},orderBy:{createdAt:'desc'},take:200}))); 

export default r;

// Stage 3 administration, backup and report helpers
r.get('/settings/setup',roles('SCHOOL_ADMIN'),async(req,res)=>{
 const [school,grades,subjects,years,teachers,classTeachers]=await Promise.all([
  prisma.school.findUnique({where:{id:req.user.schoolId}}),
  prisma.grade.findMany({where:{schoolId:req.user.schoolId},include:{streams:true}}),
  prisma.subject.findMany({where:{schoolId:req.user.schoolId},orderBy:{name:'asc'}}),
  prisma.academicYear.findMany({where:{schoolId:req.user.schoolId},include:{terms:true,exams:true},orderBy:{year:'desc'}}),
  prisma.user.findMany({where:{schoolId:req.user.schoolId,role:{in:['TEACHER','CLASS_TEACHER','SCHOOL_ADMIN']}},select:{id:true,username:true,fullName:true,role:true}}),
  prisma.classTeacherAllocation.findMany({where:{schoolId:req.user.schoolId},include:{teacher:true,grade:true,stream:true}})
 ]); res.json({school,grades,subjects,years,teachers,classTeachers});
});
r.put('/school/settings',roles('SCHOOL_ADMIN'),async(req,res)=>res.json(await prisma.school.update({where:{id:req.user.schoolId},data:{name:req.body.name,logoUrl:req.body.logoUrl||null}})));
r.delete('/grades/:id',roles('SCHOOL_ADMIN'),async(req,res)=>{const x=await own('grade',req.params.id,req.user.schoolId);if(!x)return res.status(404).json({error:'Not found'});await prisma.grade.delete({where:{id:x.id}});res.json({ok:true})});
r.delete('/streams/:id',roles('SCHOOL_ADMIN'),async(req,res)=>{const x=await own('stream',req.params.id,req.user.schoolId);if(!x)return res.status(404).json({error:'Not found'});await prisma.stream.delete({where:{id:x.id}});res.json({ok:true})});
r.delete('/subjects/:id',roles('SCHOOL_ADMIN'),async(req,res)=>{const x=await own('subject',req.params.id,req.user.schoolId);if(!x)return res.status(404).json({error:'Not found'});await prisma.subject.update({where:{id:x.id},data:{active:false}});res.json({ok:true})});
r.get('/exams',async(req,res)=>res.json(await prisma.exam.findMany({where:{schoolId:req.user.schoolId},include:{term:true,academicYear:true},orderBy:{createdAt:'desc'}})));
r.delete('/exams/:id',roles('SCHOOL_ADMIN'),async(req,res)=>{const x=await own('exam',req.params.id,req.user.schoolId);if(!x)return res.status(404).json({error:'Not found'});await prisma.exam.delete({where:{id:x.id}});res.json({ok:true})});
r.get('/backup',roles('SCHOOL_ADMIN'),async(req,res)=>{const sid=req.user.schoolId;const [school,grades,streams,subjects,students,years,terms,exams,marks,users,allocations,classTeachers]=await Promise.all([
 prisma.school.findUnique({where:{id:sid}}),prisma.grade.findMany({where:{schoolId:sid}}),prisma.stream.findMany({where:{schoolId:sid}}),prisma.subject.findMany({where:{schoolId:sid}}),prisma.student.findMany({where:{schoolId:sid}}),prisma.academicYear.findMany({where:{schoolId:sid}}),prisma.term.findMany({where:{schoolId:sid}}),prisma.exam.findMany({where:{schoolId:sid}}),prisma.mark.findMany({where:{schoolId:sid}}),prisma.user.findMany({where:{schoolId:sid},select:{id:true,username:true,fullName:true,role:true,active:true}}),prisma.teacherAllocation.findMany({where:{schoolId:sid}}),prisma.classTeacherAllocation.findMany({where:{schoolId:sid}})
]);res.json({exportedAt:new Date().toISOString(),school,grades,streams,subjects,students,years,terms,exams,marks,users,allocations,classTeachers});
});

// Automatic Excel subject/grade/stream/student detection. examId is still required because an uploaded file cannot reliably infer a database exam if multiple exams exist.
r.post('/marks/import-auto',roles('SCHOOL_ADMIN','TEACHER','CLASS_TEACHER'),upload.single('file'),async(req,res)=>{try{
 if(!req.file)return res.status(400).json({error:'Excel file required'});const wb=XLSX.read(req.file.buffer,{type:'buffer'});const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});
 const headers=rows.length?Object.keys(rows[0]):[];const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const find=(names)=>{const n=names.map(norm);const h=headers.find(x=>n.includes(norm(x)));return h};
 const adm=find(['Admission','Admission No','Admission Number','Adm No','Student ID','StudentId']);
 const nameCol=find(['Student','Student Name','Name','Full Name']);
 const gradeCol=find(['Grade','Class']); const streamCol=find(['Stream']); const subjectCol=find(['Subject']); const examCol=find(['Exam','Exam Type']); const markCol=find(['Mark','Marks','Score','Raw Mark','Raw Marks']);
 let examId=req.body.examId||null, subjectId=req.body.subjectId||null, count=0, skipped=0;
 if(!examId && examCol){const ev=String(rows[0][examCol]||'');const e=await prisma.exam.findFirst({where:{schoolId:req.user.schoolId,name:ev}});examId=e?.id}
 if(!subjectId && subjectCol){const sv=String(rows[0][subjectCol]||'');const sub=await prisma.subject.findFirst({where:{schoolId:req.user.schoolId,OR:[{name:{equals:sv,mode:'insensitive'}},{code:{equals:sv,mode:'insensitive'}}]}});subjectId=sub?.id}
 if(!examId)return res.status(400).json({error:'Could not automatically identify the exam. Select the exam once.'});
 for(const row of rows){let st=null; if(adm){st=await prisma.student.findFirst({where:{schoolId:req.user.schoolId,admissionNo:String(row[adm]).trim()}})}
  if(!st&&nameCol){const full=String(row[nameCol]).trim().split(/\s+/);if(full.length>=2)st=await prisma.student.findFirst({where:{schoolId:req.user.schoolId,firstName:{equals:full[0],mode:'insensitive'},lastName:{equals:full.slice(1).join(' '),mode:'insensitive'}}})}
  if(!st){skipped++;continue} let sid=subjectId;if(!sid&&subjectCol){const sv=String(row[subjectCol]);const sub=await prisma.subject.findFirst({where:{schoolId:req.user.schoolId,OR:[{name:{equals:sv,mode:'insensitive'}},{code:{equals:sv,mode:'insensitive'}}]}});sid=sub?.id}if(!sid){skipped++;continue}
  const n=row[markCol]===undefined||row[markCol]===''?null:Number(row[markCol]);const outOf=Number(req.body.marksOutOf||100);if(n!=null&&(n<0||n>outOf)){skipped++;continue}const pct=n==null?null:Number((n/outOf*100).toFixed(2));const g=gradePercentage(pct);await prisma.mark.upsert({where:{studentId_subjectId_examId:{studentId:st.id,subjectId:sid,examId}},update:{rawMark:n,marksOutOf:outOf,percentage:pct,grade:g.grade,points:g.points,status:n==null?'PENDING':'ENTERED',updatedBy:req.user.id},create:{schoolId:req.user.schoolId,studentId:st.id,subjectId:sid,examId,rawMark:n,marksOutOf:outOf,percentage:pct,grade:g.grade,points:g.points,status:n==null?'PENDING':'ENTERED',enteredBy:req.user.id}});count++;
 }
 res.json({imported:count,skipped,detected:{admission:adm,student:nameCol,grade:gradeCol,stream:streamCol,subject:subjectCol,exam:examCol,mark:markCol},examId,subjectId});
}catch(e){res.status(400).json({error:'Automatic import failed',detail:e.message})}});
