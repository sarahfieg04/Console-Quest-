// Console Quest the Game 
// Game states 
const SAVE_KEY = "consoleQuest.save2";  // new name, so the old test save is ignored
let DATA = null;  // console data loaded from consoles.json
let console_gen = 1; // current console generation (1-9)
let questions = null;   // question challenge in project 

// load game from fresh state 
function fresh_state() {
  return { version: 2, xp: 0, tokens: 0, collected: [], cleared: {}, unlocked: 1 };
}
// load saved game 
function load_state() 
{
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    // Only use a save made by this version of the game; ignore old test saves
    return saved && saved.version === 2 ? { ...fresh_state(), ...saved } : fresh_state();
  } catch (error) {
    return fresh_state(); 
    // If saved data is corrupted, start fresh
  }
}

// save game state to local storage if possible 
function save_state() 
{
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (error) {}
  
}

// load game state 
let state = load_state();

// Total XP needed to reach a new level 
function xp_to_reach_lvl(level) 
{
  return 50 * (2 ** (level - 1) - 1);
}
// Level for a given XP amount
function level_for_xp(xp) {
  let level = 1;
  while (xp >= xp_to_reach_lvl(level + 1)) level++;
  return level;
}
// Add XP to the player's total and check for level up
function add_XP(amount, reason) 
{
  const before = level_for_xp(state.xp);
  state.xp += amount;
  toast(`+${amount} XP · ${reason}`);
  const after = level_for_xp(state.xp);
  if (after > before) {
    toast(`LEVEL UP! You're now level ${after}`, true);
    // React level up animation (game-effects.js)
    if (window.reveal_level) window.reveal_level(after);
  }
  save_state();
  update_HUD();
}
// Add tokens to the player's total 
function add_Tokens(amount) 
{
  state.tokens += amount;
  save_state();
  update_HUD();
}

// Refresh HUD elements to reflect current state
function update_HUD() 
{
  const level = level_for_xp(state.xp);
  const start = xp_to_reach_lvl(level), next = xp_to_reach_lvl(level + 1);
  d3.select("#hud-level").text(level);
  d3.select("#xp-fill").style("width", ((state.xp - start) / (next - start) * 100) + "%");
  d3.select("#xp-text").text(`${state.xp - start} / ${next - start} XP`);
  d3.select("#hud-tokens").text(state.tokens);
  d3.select("#hud-collected").text(`${state.collected.length}/${DATA.consoles.length}`);
}

// Pop-up toast message for feedback
function toast(message, big = false)
 {
  const t = d3.select("#toasts").append("div").attr("class", big ? "toast big" : "toast").text(message);
  // messages fade out after 3 seconds
  setTimeout(() => t.remove(), 3000);
}

// Allow players to rotate thorugh screens 
function show_screen(name) 
{
  d3.selectAll(".screen").classed("active", false);
  d3.select("#screen-" + name).classed("active", true);
  window.scrollTo(0, 0);
}

// Helpers to track player collection stats 
const is_collected = c => state.collected.includes(c.name);
const console_era = gen => DATA.consoles.filter(c => c.generation === gen);
const era_info = gen => DATA.eras.find(e => e.generation === gen);
const stars = (got, out) => "★".repeat(got) + "☆".repeat(out - got); 

// Load in questions and hook up game buttons
// Title and one-line story for each era (generation)
const ERAS = [
  { generation: 1, title: "The Pong Age", blurb: " " },
  { generation: 2, title: "The Cartridge Revolution", blurb: " " },
  { generation: 3, title: "The 8-bit Revival", blurb: " " },
  { generation: 4, title: "The 16-bit Wars", blurb: " " },
  { generation: 5, title: "The 3D Leap", blurb: " " },
  { generation: 6, title: "The DVD Era", blurb: " " },
  { generation: 7, title: "HD and Motion", blurb: " " },
  { generation: 8, title: "The Connected Era", blurb: " " },
  { generation: 9, title: "The SSD Era", blurb: " " },
];

// Start the game  once the CSV has loaded
function start_game(consoles) {
  d3.json("questions.json").then(questions => {
    // Join each era with its questions 
    DATA = {
      consoles: consoles.filter(c => c.generation),
      eras: ERAS.map(e => ({ ...e, questions: questions[e.generation] || [] })),
    };
    start();
  });
}

// get the game ready and draw in the charts 
function start() 
{
  draw_legend("#legend-timeline");
  draw_legend("#legend-performance");
  draw_legend("#legend-share");
  update_HUD();
  if (state.xp > 0) d3.select("#btn-start").text("CONTINUE");
// start / continue 
  d3.select("#btn-start").on("click", () => {
    d3.select("#hud").classed("hidden", false);
    show_map();
  });
// skip the game just view the chart data 
  d3.select("#btn-skip").on("click", () => {
    state.unlocked = 9;
    state.collected = DATA.consoles.map(c => c.name);
    save_state();
    d3.select("#hud").classed("hidden", false);
    update_HUD();
    show_map();
  });
  // world map
  d3.select("#btn-map").on("click", show_map);
  d3.select("#btn-results").on("click",show_end);          
  d3.select("#btn-reset").on("click", () => {
    state = fresh_state();
    save_state();
    update_HUD();
    d3.select("#btn-start").text("PRESS START");
    d3.select("#hud").classed("hidden", true);
   show_screen("title");
  });
  d3.select("#btn-challenge").on("click",start_challenge); 
}

// World Map eras 
function show_map() {
 show_screen("map");

  // One button per era
  // Locked eras are greyed out 
  d3.select("#era-buttons").selectAll("button").data(DATA.eras).join("button")
    .attr("class", "era-btn")
    .property("disabled", e => e.generation > state.unlocked)
    .html(e => {
      const cleared = state.cleared[e.generation];
      const status = e.generation > state.unlocked ? " Locked 🔒"
        : cleared != null ? `<span class="gold">${stars(cleared, e.questions.length)}</span>`
        : `${console_era(e.generation).filter(is_collected).length}/${console_era(e.generation).length} collected`;
      return `<b>Era ${e.generation} · ${e.title}</b><small>${status}</small>`;
    })
    .on("click", (event, e) => show_era(e.generation));

  //If every ear is cleared, move to the results screen.
  const allCleared = DATA.eras.every(e => state.cleared[e.generation] != null);
  d3.select("#map-done").classed("hidden", !allCleared);

  // The timeline only shows consoles collected so far 
  draw_timeline(DATA.consoles.filter(is_collected));
}

// Era levels and Collecting the Consoles 
// Show which era the player is in 
function show_era(gen) {
  console_gen = gen;
  questions = null;
  const era = era_info(gen);
  d3.select("#era-eyebrow").text(`ERA ${gen} OF 9`);
  d3.select("#era-title").text(era.title);
  d3.select("#era-blurb").text(era.blurb);
  d3.select("#cards").classed("hidden", false);
  d3.select("#challenge").classed("hidden", true);
 show_screen("era");
  render_cards();
  update_challenge();   // update the button before the charts, so it's always right
  draw_era_charts();
}

// Draw the console cards on the left of each era screen 
function render_cards() 
{
  d3.select("#cards").selectAll("button").data(console_era(console_gen), c => c.name).join("button")
    .attr("class", c => is_collected(c) ? "card collected" : "card")
    .style("border-left-color", c => is_collected(c) ? COLOR[c.group] : null)
    .html(c => is_collected(c)
      ? `<b>${c.name}</b><small>${c.company} · ${c.year}</small>
         <small>CPU: ${c.cpu != null ? format_MHz(c.cpu) : "none"} · RAM: ${c.ram != null ? format_MB(c.ram) : "none"}</small>
         <small>Price: ${c.price != null ? formatMoney(c.price) : "n/a"} · Sold: ${c.units != null ? c.units + "M" : "n/a"}</small>`
      : `<b>???</b><small>A ${c.company} console from ${c.year}</small><small class="gold">Click to collect</small>`)
    .on("click", (event, c) => { if (!is_collected(c)) collect(c); });
}

// Allow the play to collect consoles and add them in 
function collect(c) 
{
  state.collected.push(c.name);
  const xp = 10 * 2 ** (c.generation - 1);
  // React pop-up card for the new console (game-effects.js)
  if (window.reveal_console) window.reveal_console(c, xp);
  add_XP(xp, "Collected " + c.name);
  render_cards();
  update_challenge();   // update the button before the charts, so it's always right
  draw_era_charts();
}

// The charts show collected consoles from this era and every earlier one.
function draw_era_charts() 
{
  const known = DATA.consoles.filter(c => c.generation <= console_gen && is_collected(c));
  setup_perf_chart(known);
  draw_price(known);
  draw_popular(known);
}

// Change the challenege state for each of the questions answered 
// Change the challenge button for this era
function update_challenge() 
{
  const all = console_era(console_gen);
  const got = all.filter(is_collected).length;
  const cleared = state.cleared[console_gen];
  const total = era_info(console_gen).questions.length;
  const button = d3.select("#btn-challenge");
  if (cleared === total) 
    {
    // Every question answered correctly = done, but the player can still play it again
    button.property("disabled", false).text(`Perfect! ${stars(cleared, total)} · Play again`);
  } else if (got < all.length) 
    {
    // Still collecting = yellow, but it reminds you to collect first
    button.property("disabled", false).text(`Collect all consoles first in this era (${got}/${all.length})`);
  } else if (cleared != null) 
    {
    // Taken before but not perfect = yellow, try again
    button.property("disabled", false).text(`Try again for all stars (best ${stars(cleared, total)})`);
  } else 
    {
    button.property("disabled", false).text("Take the challenge");
  }
}
// Start the challenge for the player 
function start_challenge()
 {
 // Not every console collected yet
  const all = console_era(console_gen);
  if (all.filter(is_collected).length < all.length) 
    {
    toast("Collect all the consoles in this era first!");
    return;
  }
  questions = { questions: era_info(console_gen).questions, index: 0, correct: 0 };
  d3.select("#cards").classed("hidden", true);
  d3.select("#challenge").classed("hidden", false);
  d3.select("#btn-challenge").property("disabled", true);
  show_question();
}

// Display the questions in each challenge 
function show_question() 
{
  const q = questions.questions[questions.index];
  const panel = d3.select("#challenge").html("");
  panel.append("div").attr("class", "gold").text(`QUESTION ${questions.index + 1} OF ${questions.questions.length}`);
  panel.append("h2").text(q.text);
  panel.append("p").attr("class", "subtitle").text("Hint: the charts on the right have the answer.");
  panel.selectAll(".q-option").data(q.options).join("button")
    .attr("class", "q-option")
    .text(name => name)
    .on("click", (event, name) => answer(q.options.indexOf(name)));
  panel.append("p").attr("id", "feedback");
}

// Allow player to select an answer
// Check if answer is correct and update the HUD 
function answer(choice) 
{
  const q = questions.questions[questions.index];
  const right = choice === q.answer;
  // Lock the buttons and color the right (and wrong) answer
  d3.selectAll(".q-option").property("disabled", true)
    .classed("right", (name, i) => i === q.answer)
    .classed("wrong", (name, i) => i === choice && !right);
  if (right) 
    {
    questions.correct++;
    add_Tokens(10);
    add_XP(5 * 2 ** (console_gen - 1), "Correct answer");
  }
  d3.select("#feedback").html(`<b>${right ? "Correct! +10 tokens." : "Sorry! Not quite."}</b> ${q.explain}`);
  const last = questions.index === questions.questions.length - 1;
  d3.select("#challenge").append("button").attr("class", "big-btn")
    .text(last ? "Finish" : "Next question")
    .on("click", () => {
      if (last) complete_challenge();
      else { questions.index++; show_question(); }
    });
}

// Record Players score after completing a challenge
function complete_challenge()
 {
  const gen = console_gen, total = questions.questions.length;
  // Keep the player's best score for this era
  state.cleared[gen] = Math.max(state.cleared[gen] ?? 0, questions.correct);
  if (state.unlocked === gen && gen < 9) state.unlocked = gen + 1;
  save_state();
  update_challenge();
    // Empty challenge panel if completed 
  const panel = d3.select("#challenge").html("");
  panel.append("h2").text(`Era ${gen} cleared!`);
  panel.append("div").attr("class", "stars").text(stars(questions.correct, total));
  panel.append("p").text(`You got ${questions.correct} of ${total} right.`);
  if (gen < 9) {
    panel.append("p").attr("class", "gold").text(`Era ${gen + 1} is unlocked.`);
    panel.append("button").attr("class", "big-btn").text(`Go to era ${gen + 1}`).on("click", () => show_era(gen + 1));
  } else {
    panel.append("button").attr("class", "big-btn").text("View your results").on("click", show_end);
  }
  panel.append("p").append("button").text("Back to World Map").on("click", show_map);
  questions = null;
}

// Results screen 
function show_end() 
{
 show_screen("end");
  const totalStars = d3.sum(Object.values(state.cleared));
  const maxStars = d3.sum(DATA.eras, e => e.questions.length);

  // Work out each growth trend with from charts.js
  const trend_for = field => growth_trend(DATA.consoles.filter(c => c.year && c[field] > 0)
    .map(c => ({ year: c.year, value: c[field] })));
  const t = { ram: trend_for("ram"), media: trend_for("media"), cpu: trend_for("cpu") };
  // Display result stats 
  d3.select("#end-panel").html(`
    <div class="gold">QUEST COMPLETE</div>
    <h2 style="font-size: 28px;">You reached level ${level_for_xp(state.xp)}</h2>
    <p>${state.xp.toLocaleString()} XP · ${state.tokens} tokens · ${totalStars} of ${maxStars} stars</p>
    <p>Your XP doubled with every level, just like game consoles did! :</p>
    <ul>
      <li><b>RAM</b> doubled about every <b>${t.ram.doubling_years.toFixed(1)} years</b></li>
      <li><b>Game media capacity</b> doubled about every <b>${t.media.doubling_years.toFixed(1)} years</b></li>
      <li><b>CPU speed</b> doubled about every <b>${t.cpu.doubling_years.toFixed(1)} years</b></li>
    </ul>
    <button class="big-btn" id="btn-end-map">Back to the world map</button>`);
  d3.select("#btn-end-map").on("click", show_map);
}