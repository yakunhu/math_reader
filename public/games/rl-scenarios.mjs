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
  {...utility,...workdays,file:'rl-murphy.mjs',pages:'13–14',legend:{path:'Path probability',value:'Policy value'}},
  {...episodic,file:'rl-episodic.mjs',pages:'14–15',legend:{return:'Return',discount:'Discounting'},defaultConcrete:true},
  {...universal,file:'rl-universal.mjs',pages:'15–17',legend:{belief:'Belief',signal:'Observation',parameter:'Policy'}},
  {...pomdp,file:'rl-pomdp.mjs',pages:'17–18',legend:{transition:'Transition',signal:'Likelihood',weight:'State weight'}},
  {...mdp,file:'rl-mdp.mjs',pages:'18–19',legend:{transition:'Transition',signal:'Reward law',weight:'Mean reward'}},
  {...goal,file:'rl-goal.mjs',pages:'19',legend:{transition:'Reward',signal:'Similarity',weight:'Embeddings'}},
  {...contextual,file:'rl-context.mjs',pages:'19',legend:{transition:'Context',signal:'Transition',weight:'Mean reward'}},
  {...bandits,file:'rl-bandits.mjs',pages:'19–20',legend:{transition:'Context',signal:'Reward',weight:'Traffic'}},
  {...belief,file:'rl-belief.mjs',pages:'20–21',legend:{transition:'Belief / α',signal:'Evidence / β',weight:'Parameters'}}
];
export const byScenario=new Map(scenarios.map(s=>[s.scenarioId,s]));
export const tourExample={scenario:contextual,equation:contextual.equations.find(eq=>eq.id==='ctx-draw')};
