function createScenarioOption(id, label, completed) {
  const option = new Option(completed ? label + " ✅" : label, id);
  if (completed) option.setAttribute("aria-label", label + ", completed");
  return option;
}
