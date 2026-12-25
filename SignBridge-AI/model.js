// Lightweight, real example-based classifier. Only static, one-handed poses are supported.
export const MIN_SAMPLES = 12;
export const FEATURES = 63;
export function features(points) {
  if (!Array.isArray(points) || points.length !== 21 || !points.every(p=>[p.x,p.y,p.z].every(Number.isFinite))) return null;
  const wrist = points[0]; const relative=points.map(p=>[p.x-wrist.x,p.y-wrist.y,p.z-wrist.z]);
  const scale=Math.max(...relative.map(p=>Math.hypot(...p)));
  if(scale<1e-6)return null;
  return relative.flatMap(p=>p.map(v=>v/scale));
}
export const validVector=v=>Array.isArray(v)&&v.length===FEATURES&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1.01);
export function distance(a,b){return Math.sqrt(a.reduce((total,x,i)=>total+(x-b[i])**2,0)/FEATURES)}
export function trainedLabels(data){return Object.keys(data).filter(k=>Array.isArray(data[k])&&data[k].length>=MIN_SAMPLES)}
export function classify(vector,data){
  const labels=trainedLabels(data);
  if(!validVector(vector)||labels.length<2)return null;
  const ranks=labels.map(label=>{
     const distances=data[label].map(sample=>distance(vector,sample)).sort((a,b)=>a-b).slice(0,5);
     return {label,d:distances.reduce((a,b)=>a+b,0)/distances.length};
  }).sort((a,b)=>a.d-b.d);
  const best=ranks[0], next=ranks[1], margin=next.d-best.d;
  const score=Math.max(0,Math.min(1,1-best.d/0.22)) * Math.max(0,Math.min(1,margin/0.07));
  if(best.d>0.16||margin<0.025||score<0.45)return {label:null,score,distance:best.d};
  return {label:best.label,score,distance:best.d};
}
export function validate(data){
  let correct=0,total=0;
  for(const label of trainedLabels(data)){
    if(data[label].length<MIN_SAMPLES+1)continue;
    for(let i=0;i<data[label].length;i++){
      const copy={...data,[label]:data[label].filter((_,j)=>j!==i)};
      const result=classify(data[label][i],copy);total++;if(result?.label===label)correct++;
    }
  }
  return {correct,total};
}
