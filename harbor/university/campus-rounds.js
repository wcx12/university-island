// The timetable picks a first stop and an order, never a hard deadline.
// A player can still call Eleven over to any of the four familiar places.
const visits={
  dawn:['gym','canteen','center','court'],
  day:['canteen','center','gym','court'],
  sunset:['court','canteen','gym','center'],
  blue:['canteen','court','center','gym'],
  night:['center','canteen','gym','court'],
};
const places=period=>visits[period]??visits.day;
export function nextVisit(period,here){
  const order=places(period);
  return order[(order.indexOf(here)+1)%order.length];
}

// Tick only while the island is running. If the lighting changes during a
// visit, wait for the visitor to leave, then use the most recent period.
export function createRounds(start){
  let period=start,remaining=72,hold=0,changed=false;
  return {
    first:nextVisit(start),
    next:here=>changed && nextVisit(period)!==here ? nextVisit(period) : nextVisit(period,here),
    reserve(){hold=150;},
    update(light,dt,here,busy,walk){
      if(light!==period){
        period=light;
        changed=nextVisit(period)!==here;
        remaining=changed?0:72;
      }
      hold=Math.max(0,hold-dt);
      if(hold || busy || dt<=0) return;
      remaining-=dt;
      if(remaining>0) return;
      const stop=changed ? nextVisit(period) : nextVisit(period,here);
      if(stop===here || walk(stop)){
        changed=false;
        remaining=78;
      }else remaining=12;
    },
  };
}

const remarks={
  gym:['我还差最后一组。帮我从七数到十？','One set left. Count me from seven to ten?'],
  canteen:['先把书包放对面，我去多拿一双筷子。','Save the seat with your bag. I’ll get another pair of chopsticks.'],
  center:['摆两次经过最低点，你看它往哪边走。','Watch which way the bob goes each time it crosses the bottom.'],
  court:['我把球传低一点。这回你来决定投不投。','I’ll keep the pass low. You decide whether to shoot.'],
};
export function visitRemark(place,lang){
  return remarks[place]?.[lang==='zh'?0:1]??'';
}
