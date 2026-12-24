export const players=['Rohit','Gill','Kohli','Iyer','Rahul','Hardik','Jadeja','Axar','Kuldeep','Bumrah','Siraj'];
export const bucket=n=>n<=5?'0-5':n<=10?'6-10':'11+';
export function points(predicted,runs){const order=['0-5','6-10','11+'];const d=Math.abs(order.indexOf(predicted)-order.indexOf(bucket(runs)));return d===0?10:d===1?3:0;}
export function nextDelivery(last,outcome){
 const reset=!last||last.ended, innings=reset?(last?.innings||0)+1:last.innings;
 const legal=reset?0:last.legal, over=Math.floor(legal/6);
 const wide=outcome==='WD', wicket=outcome==='W', runs=wide?1:wicket?0:outcome;
 const n=legal+Number(!wide), wickets=(reset?0:last.wickets)+Number(wicket), total=(reset?0:last.total)+runs;
 const batter=reset?players[0]:last.nextBatter;
 let striker=batter, nonStriker=reset?players[1]:(last.nonStriker||players[1]);
 if(wicket)striker=players[Math.min(wickets+1,10)];
 if(!wide&&!wicket&&runs%2===1)[striker,nonStriker]=[nonStriker,striker];
 if(!wide&&n%6===0)[striker,nonStriker]=[nonStriker,striker];
 return {type:'ball',seq:(last?.seq||0)+1,innings,over,ball:legal%6+1,runs,wicket,wide,legal:n,total,wickets,batter,nextBatter:striker,nonStriker,overs:`${Math.floor(n/6)}.${n%6}`,runRate:n?Number((total*6/n).toFixed(2)):0,ended:n>=120||wickets>=10,commentary:`${batter}: ${wide?'wide':wicket?'wicket':runs+' run(s)'}.`};
}
