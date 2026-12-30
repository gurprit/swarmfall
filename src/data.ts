export const weapons=[
{name:'Arrow',cost:45,d:14,time:.46,r:255,color:'#efca70',path:'Pierce → twin shot → rapid ballista'},
{name:'Bomb',cost:65,d:47,time:2,r:245,color:'#ff904f',path:'Blast → clusters → artillery'},
{name:'Tesla',cost:80,d:21,time:1.1,r:215,color:'#93afff',path:'Stun → extra chains → storm'},
{name:'Rocket',cost:95,d:60,time:1.85,r:345,color:'#ff627b',path:'Homing blast → twin → barrage'},
{name:'Frost',cost:55,d:10,time:1.3,r:200,color:'#63ecff',path:'Chill → deep freeze → blizzard'},
{name:'Gravity',cost:75,d:15,time:1.8,r:225,color:'#d58aff',path:'Pull → vortex → singularity'},
{name:'Defender',cost:0,d:19,time:.35,r:238,color:'#fff6cb',path:''}]
export const foes=[
{name:'Swarm',hp:18,v:51,p:3},{name:'Runner',hp:24,v:86,p:4},{name:'Brute',hp:90,v:33,p:10},{name:'Armoured',hp:56,v:44,p:6},{name:'Support',hp:44,v:40,p:4},{name:'Colossus',hp:1450,v:27,p:28}]
export const upgrades=['Damage +25%','Fire rate +18%','Extra bolt','Speed +15%','Magnet +40','Tower damage +18%','Tower rate +15%','Blast radius +18%','Chain +1','Freeze +0.4s','Scrap +25%']
export function wave(n:number){return {count:Math.round(30+6*n+1.45*n*n),duration:36+Math.min(24,n*1.5),health:1+.09*(n-1)+.015*(n-1)**2,boss:n%10===0,types:Math.min(5,1+Math.floor(n/2))}}
