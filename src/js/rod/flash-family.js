// Approximate wild-type means read from Fig. 4B (Bocchero & Pahlberg,
// 2023, doi:10.1523/ENEURO.0390-23.2023). The last column is a rounded
// simulation result reproduced by tests/rod-bright.test.mjs.
export const comparison=[
  [4.7,.11,.15],[9.4,.34,.27],[19,.47,.48],[38,.69,.69],
  [76,.82,.87],[150,.93,.97],[300,.98,.99]
];
export const familyCounts=[1,2,10,30,100,300];
// Four decades with the same rounded logarithmic detents each decade.
export const levels=[.03,.05,.1,.2,.3,.5,1,2,3,5,10,20,30,50,100,200,300];

// Store only the two comparison traces. Trial options reproduce all
// molecular fields and the ribbon sample when a recording is recalled.
export function keepTrace(patch,index,trace){
  return {options:patch.options,index,count:trace.captures.length,
    frames:trace.frames.map(({time,suppression,voltage})=>({time,suppression,voltage}))};
}
