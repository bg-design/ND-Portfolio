// Illustrative records only. Nothing here reads from or writes to Flux.
(() => {
  const alarms = {
    "04": ["Output fell to zero after a temperature alarm. The other turbines are still reporting power.", "Review alarm history"],
    "07": ["Output is 0.6 MW while most nearby turbines are above 2 MW. Is a power limit in effect?", "Check curtailment records"],
    "12": ["No recent reading. There’s a gap in the feed, so we can’t tell how much power this turbine is producing.", "Check the last transmission"]
  };
  const queue = document.querySelectorAll(".fx-queue button");
  const fleet = document.querySelectorAll(".fx-fleet li");
  const detail = document.querySelector("#fx-detail");
  queue.forEach(button => button.addEventListener("click", () => {
    const id = button.dataset.turbine;
    const [evidence, next] = alarms[id];
    queue.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    fleet.forEach(tile => tile.removeAttribute("aria-current"));
    fleet[Number(id) - 1].setAttribute("aria-current", "true");
    detail.querySelector("strong").textContent = button.textContent.trim().replace(/\s+/, " · ");
    detail.querySelector("p").textContent = evidence;
    detail.querySelector("b").textContent = next;
  }));

  const input = document.querySelector("#fx-query");
  const title = document.querySelector("#fx-result strong");
  const description = document.querySelector("#fx-result span");
  const examples = [
    ["bess battery energy storage system", title.textContent, description.textContent],
    ["locked out login access mfa passkeys", "Set up MFA and passkeys", "The phrase “locked out” leads to the sign-in guide, even though those words aren’t in its title."],
    ["landowner 1099 forms tax finance", "Generate 1099-NEC forms", "A six-step guide under Finance, plus the year-end playbook for the full process."]
  ];
  function search() {
    const query = input.value.trim().toLowerCase();
    const match = query && examples.find(([terms]) => query.split(/\s+/).every(word => terms.includes(word)));
    title.textContent = match ? match[1] : query ? "No match in this sample" : "Choose an example";
    description.textContent = match ? match[2] : "Try BESS, locked out or landowner 1099 forms.";
  }
  input.addEventListener("input", search);
  document.querySelectorAll(".fx-chips button").forEach(button => {
    button.addEventListener("click", () => {
      input.value = button.textContent;
      search();
    });
  });
  search();
})();
