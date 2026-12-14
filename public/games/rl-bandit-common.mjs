import {source as book} from './rl-murphy.mjs';
import {abstractSpan,concreteFormula} from '../assets/math-analyzer.mjs';

export const page=n=>book.url.split('#')[0]+'#page='+n;
export const bookInfo={title:book.title,author:book.author,edition:book.edition,basis:'book',kind:'quote'};
export const syntax={
  '(':['Opening parenthesis','Starts the inputs to a function or the event being evaluated.'],
  ')':['Closing parenthesis','Ends those inputs or the event being evaluated.'],
  '{':['Opening brace','Starts the collection of items listed here.'],
  '}':['Closing brace','Ends the collection of items.'],
  ',':['Separator','Separates inputs or entries. In an indicator, both conditions must hold.'],
  '∣':['Given','The values to the right are known when calculating the probability on the left.'],
  '=':['Equality','Both sides describe the same quantity. Inside a probability or indicator this tests whether two values match.'],
  '−':['Subtraction','Go back one round from the time index on the left.'],
  '1':['One','In a time index this is one round. In a binary reward it denotes success.'],
  t:['Round','The time index that identifies a particular decision.'],
  p:['Probability model','Assigns probabilities or densities to the possible values of the quantity in parentheses.'],
  f:['Reward model','A function that maps its inputs and unknown parameters to an expected reward.'],
  a:['Action','The option the agent chooses. Each available option is called an arm.'],
  o:['Observation','The context the agent sees before choosing an action.'],
  r:['Reward','The outcome the agent observes after taking an action.'],
  R:['Expected reward','The average reward for the given action and, where applicable, the observed context.']
};

export function roleFactory(equations) {
  const index=new Map(equations.map(eq=>[eq.id,eq]));
  return (key,latex,title,definition,ids,type='probability',kind='Function',types=[])=>({
    key,latex,title,definition,type,kind,types,
    targets:ids.map(entry=>{
      const [id,fragment]=Array.isArray(entry)?entry:[entry,latex];
      return abstractSpan(index.get(id),fragment);
    })
  });
}
export const fmt=n=>String(+n.toFixed(4));
export const value=(n,role)=>[fmt(n),role];
export function calculation(id,ref,label,result,pairs) {
  return {id,ref,label,result,...concreteFormula(pairs)};
}
export function groupedRole(line,from,to) {
  if (!line) return;
  if (from===to) return line.roles[from];
  if (from===0 && (to===line.roles.length-1 || to===line.roles.length-3)) return line.result;
}
