// Console Quest Pop-up Effects (React)
// Animated pop-ups when the player collects a console or levels up


// React without JSX: 
const h = React.createElement;
const { useState, useEffect } = React;

// Lets the rest of the game show a pop-up (filled in once the layer is on the page)
let show_effect = null;

// Pop-up layer: shows one pop-up at a time, then hides it
function EffectLayer() 
{
  // pop-up showing right now (null = nothing)
  const [effect, setEffect] = useState(null);

  // Connect the layer to the game once it's on the page
  useEffect(() => { show_effect = setEffect; }, []);

  // Hide the pop-up after a moment, level ups stay a little longer
  useEffect(() => {
    if (!effect) return;
    const timer = setTimeout(() => setEffect(null), effect.kind === "level" ? 2200 : 1600);
    // a new pop-up cancels the old timer
    return () => clearTimeout(timer);
  }, [effect]);

  if (!effect) return null;
  return h("div", { className: "fx-layer" },
    effect.kind === "level"
      ? h(LevelUp, { key: effect.id, level: effect.level })
      : h(ConsoleCard, { key: effect.id, c: effect.c, xp: effect.xp }));
}

// Card for a newly collected console in its company's brand color
function ConsoleCard({ c, xp }) 
{
  const color = COLOR[c.group];
  // Same shape as the charts, just bigger
  const shape = d3.symbol(SHAPE[c.group], 900)();
  return h("div", { className: "fx-card", style: { borderColor: color, boxShadow: `0 0 48px ${color}` } },
    h("div", { className: "fx-label" }, "CONSOLE COLLECTED"),
    h("svg", { width: 60, height: 60, className: "fx-shape" },
      h("path", { d: shape, transform: "translate(30,30)", fill: color })),
    h("h2", null, c.name.split(" / ")[0]),
    h("p", null, `${c.company} · ${c.year}`),
    h("div", { className: "fx-xp" }, `+${xp} XP`));
}

// Level up message with a star burst
function LevelUp({ level }) 
{
  // 8 stars, one every 45 degrees, each flies outward
  const stars = d3.range(8).map(i =>
    h("span", { key: i, className: "fx-ray", style: { transform: `rotate(${i * 45}deg)` } },
      h("span", { className: "fx-star", style: { animationDelay: `${i * 0.04}s` } }, "★")));
  return h("div", { className: "fx-level" },
    h("div", { className: "fx-stars" }, stars),
    "LEVEL UP!",
    h("small", null, `You're now level ${level}`));
}

// Add the pop-up layer to the page
const fx_root = document.createElement("div");
document.body.appendChild(fx_root);
ReactDOM.createRoot(fx_root).render(h(EffectLayer));

// Functions game.js calls
// Date.now() gives each pop-up a new id so the animation restarts every time
window.reveal_console = (c, xp) => { if (show_effect) show_effect({ kind: "console", c, xp, id: Date.now() }); };
window.reveal_level = level => { if (show_effect) show_effect({ kind: "level", level, id: Date.now() }); };