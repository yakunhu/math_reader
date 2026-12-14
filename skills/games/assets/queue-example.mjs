// A two-step example of generating the board, saved checkpoints, and rubrics together.
export function makeQueueScenario(instance = 0) {
  if (!Number.isSafeInteger(instance) || instance < 0) throw new RangeError("Invalid problem number");
  const labels = ["A", "B", "C"].map(prefix => prefix + (instance + 1));
  const destination = labels[instance % labels.length];
  const ready = labels.filter(label => label !== destination);
  const graph = ready.map(node => node + " → " + destination).join(", ");
  const given = "Directed edges: " + graph + ".";
  const labelsRule = expected => ({kind:"labels", domain:labels, expected, ordered:true});
  return {
    id:"queue", title:"Topological queue", level:"Foundations", instance,
    steps:[
      {id:"initialize", practices:["initial-queue"], given,
        action:"Identify all vertices with no incoming edges and put them in the queue.",
        prompt:"Which vertices enter the queue first, in order?", answer:ready.join(", "),
        resultRule:labelsRule(ready), hint:"Count the arrows pointing into each vertex. Break ties alphabetically."},
      {id:"take", practices:["dequeue"], given:given+" Initialization is complete and nothing has been removed.",
        action:"Dequeue the vertex at the front.", prompt:"Which vertex do you dequeue?",
        answer:ready[0], resultRule:labelsRule([ready[0]]), hint:"The queue follows FIFO. Ties are enqueued alphabetically."}
    ]
  };
}
