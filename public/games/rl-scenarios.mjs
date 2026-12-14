import * as utility from './rl-murphy.mjs';
import * as workdays from './rl-concrete.mjs';
import * as episodic from './rl-episodic.mjs';
import * as universal from './rl-universal.mjs';
import * as pomdp from './rl-pomdp.mjs';
import * as mdp from './rl-mdp.mjs';
import * as goal from './rl-goal.mjs';
import * as contextual from './rl-context.mjs';
import * as bandits from './rl-bandits.mjs';
import * as belief from './rl-belief.mjs';

export const gameId=utility.gameId;
export const scenarios=[
  {...utility,...workdays,file:'rl-murphy.mjs',pages:'13–14'},
  {...episodic,file:'rl-episodic.mjs',pages:'14–15',defaultConcrete:true},
  {...universal,file:'rl-universal.mjs',pages:'15–17'},
  {...pomdp,file:'rl-pomdp.mjs',pages:'17–18'},
  {...mdp,file:'rl-mdp.mjs',pages:'18–19'},
  {...goal,file:'rl-goal.mjs',pages:'19'},
  {...contextual,file:'rl-context.mjs',pages:'19'},
  {...bandits,file:'rl-bandits.mjs',pages:'19–20'},
  {...belief,file:'rl-belief.mjs',pages:'20–21'}
];
export const byScenario=new Map(scenarios.map(s=>[s.scenarioId,s]));
export const tourExample={scenario:episodic,equation:episodic.equations.find(eq=>eq.id==='1.9')};
