// Dados anônimos e apenas para demonstração. Nenhum dado pessoal no bundle.
export const sample = [
 ['Biologia',8.5,9.2,9.4],
 ['Desenvolvimento de aplicações para dispositivos móveis',9.4,9.2,9.6],
 ['Educação física',9.5,9.5,9.7],
 ['Filosofia',9.6,10,9.3],
 ['Física',9,9,9.7],
 ['Geografia',9.3,9,9],
 ['Gestão de startups III',9.5,9.3,9.8],
 ['História',9.7,10,10],
 ['Língua estrangeira - Espanhol',9.2,9,9.5],
 ['Língua estrangeira - Inglês',8.5,9,9.3],
 ['Língua portuguesa',9.4,8.5,9.6],
 ['Matemática',9.8,9,9.4],
 ['Projeto integrador TI',9.5,9.7,9.5],
 ['Qualidades e testes de softwares',9.2,9.2,9.8],
 ['Química',9.4,9.5,8.5],
 ['Sociologia',9.6,9.3,9.5],
 ['Estágio curricular',9.5,9.6,9.4],
 ['Preparação e avaliação da prática de estágio',9.9,9.7,9.2],
].map(([subject,...grades],i)=>({subject,grades,absences:[0,1,0,2,0,0,1,0,1,0,0,2,0,0,1,0,0,0][i]}))
export const demoData = {name:'Estudante de demonstração',course:'Técnico em Desenvolvimento de Sistemas',className:'3ª série · Turma J · Integral',year:2026,rows:sample,source:'simulation'}
export const format = n => n == null ? '—' : Number(n).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})
export const sum = grades => grades.some(n=>n!=null)?grades.reduce((a,n)=>a+(n??0),0):null
export const mean = grades => {const v=grades.filter(n=>n!=null);return v.length?sum(v)/v.length:null}
export function validateAcademic(d){
 if(!d || typeof d!=='object'||!Array.isArray(d.rows)||!d.rows.length||d.rows.length>100) throw new Error('Arquivo inválido: lista de disciplinas ausente.')
 const rows=d.rows.map(r=>{
  if(typeof r.subject!=='string'||!r.subject.trim()||!Array.isArray(r.grades)||r.grades.length!==3||r.grades.some(n=>n!==null&&(typeof n!=='number'||!Number.isFinite(n)||n<0||n>10))) throw new Error('Cada disciplina precisa de três notas entre 0 e 10 ou null.')
  if(!Number.isInteger(r.absences)||r.absences<0||r.absences>999) throw new Error('Faltas inválidas.')
  return {subject:r.subject.slice(0,150),grades:r.grades,absences:r.absences}
 })
 const strings={};for(const k of ['name','course','className','registration'])strings[k]=typeof d[k]==='string'?d[k].slice(0,150):''
 const avatar=typeof d.avatar==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d.avatar)&&d.avatar.length<1800000?d.avatar:null
 return {...strings,avatar,year:Number(d.year)||2026,rows,source:'simulation'}
}
