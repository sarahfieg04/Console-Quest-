// load in data , each company with the console, generation pairs 
const CONSOLE_INFO = {
  "Magnavox Odyssey": ["Magnavox", 1], "Coleco Telstar": ["Coleco", 1],
  "Atari 2600": ["Atari", 2], "Intellivision": ["Mattel", 2], "ColecoVision": ["Coleco", 2], "Atari 5200": ["Atari", 2],
  "NES / Famicom": ["Nintendo", 3], "Sega Master System": ["Sega", 3], "Atari 7800": ["Atari", 3],
  "TurboGrafx-16 / PC Engine": ["NEC", 4], "Sega Genesis / Mega Drive": ["Sega", 4], "Game Boy (incl. Color)": ["Nintendo", 4],
  "Sega Game Gear": ["Sega", 4], "SNES / Super Famicom": ["Nintendo", 4],
  "PlayStation": ["Sony", 5], "Sega Saturn": ["Sega", 5], "Nintendo 64": ["Nintendo", 5],
  "Dreamcast": ["Sega", 6], "PlayStation 2": ["Sony", 6], "GameCube": ["Nintendo", 6], "Xbox": ["Microsoft", 6], "Game Boy Advance": ["Nintendo", 6],
  "Nintendo DS": ["Nintendo", 7], "PSP": ["Sony", 7], "Xbox 360": ["Microsoft", 7], "PlayStation 3": ["Sony", 7], "Wii": ["Nintendo", 7],
  "Nintendo 3DS": ["Nintendo", 8], "PS Vita": ["Sony", 8], "Wii U": ["Nintendo", 8], "PlayStation 4": ["Sony", 8],
  "Xbox One": ["Microsoft", 8], "Nintendo Switch": ["Nintendo", 8],
  "PlayStation 5": ["Sony", 9], "Xbox Series X|S": ["Microsoft", 9], "Nintendo Switch 2": ["Nintendo", 9],
};

//load in CPI data for inflation adjustment
const CPI = {
  1972: 41.8, 1973: 44.4, 1974: 49.3, 1975: 53.8, 1976: 56.9, 1977: 60.6, 1978: 65.2, 1979: 72.6,
  1980: 82.4, 1981: 90.9, 1982: 96.5, 1983: 99.6, 1984: 103.9, 1985: 107.6, 1986: 109.6, 1987: 113.6,
  1988: 118.3, 1989: 124.0, 1990: 130.7, 1991: 136.2, 1992: 140.3, 1993: 144.5, 1994: 148.2, 1995: 152.4,
  1996: 156.9, 1997: 160.5, 1998: 163.0, 1999: 166.6, 2000: 172.2, 2001: 177.1, 2002: 179.9, 2003: 184.0,
  2004: 188.9, 2005: 195.3, 2006: 201.6, 2007: 207.342, 2008: 215.303, 2009: 214.537, 2010: 218.056,
  2011: 224.939, 2012: 229.594, 2013: 232.957, 2014: 236.736, 2015: 237.017, 2016: 240.007, 2017: 245.120,
  2018: 251.107, 2019: 255.657, 2020: 258.811, 2021: 270.970, 2022: 292.655, 2023: 304.702, 2024: 313.689, 2025: 321.943,
};

const BASE_YEAR = 2025; // base year for inflation adjustment

// company identifers 
const GROUPS = ["Nintendo", "Sony", "Sega", "Microsoft", "Misc"];
// Company brand colors: Nintendo red, PlayStation blue, Sega light blue, Xbox green, gray for the rest
const COLOR = { Nintendo: "#e60012", Sony: "#0070d1", Sega: "#5cc8f5", Microsoft: "#52b043", Misc: "#b8bac6" };
const SHAPE = { Nintendo: d3.symbolCircle, Sony: d3.symbolSquare, Sega: d3.symbolTriangle, Microsoft: d3.symbolDiamond, Misc: d3.symbolCross };

// Convert CSV values to numbers 
function num(value) {
  if (value == null) return null;
  const cleaned = String(value).replace(/[$,\s]/g, "");
  return cleaned === "" || isNaN(+cleaned) ? null : +cleaned;
}

// Adjust for inflation using the CPI 
function adjust_for_inflation(price, year) {
  if (price == null || year == null) return null;
  const cpiYear = Math.min(year, BASE_YEAR);
  return CPI[cpiYear] ? price * CPI[BASE_YEAR] / CPI[cpiYear] : null;
}

// Load in CSV file
d3.csv("console_data.csv").then(rows => {
  const consoles = rows.map(r => {
    const name = r["Console"].trim();
    const [company, generation] = CONSOLE_INFO[name] || ["Unknown", null];
    if (!CONSOLE_INFO[name]) console.warn("No company/generation for:", name);
    const year = num(r["Release year"]);
    const price = num(r["Unit price (US$)"]);
    return {
      name, company, generation, year, price,
      group: GROUPS.includes(company) ? company : "Misc",
      units: num(r["Units sold (millions)"]),
      ram: num(r["RAM (MB)"]),
      cpu: num(r["CPU (MHz)"]),
      media: num(r["Game media capacity (MB)"]),
      priceAdjusted: adjust_for_inflation(price, year),
    };
  });

 // console.log(consoles);  


  // Draw everything
  // Block charts from being redraw in-game 
//  draw_legend("#legend-timeline");
//  draw_legend("#legend-performance");
//  draw_legend("#legend-share");
//  draw_timeline(consoles);
//  setup_perf_chart(consoles);
//  draw_price(consoles);
// draw_popular(consoles);

// Start Game 
start_game(consoles);

});

// tooltip functions
//Display text on hover over a data point
const tooltip = d3.select("#tooltip");
function show_tooltip(event, html) 
{
  tooltip.html(html).style("opacity", 1)
    .style("left", (event.clientX + 14) + "px").style("top", (event.clientY + 14) + "px");
}
function hideTooltip() { tooltip.style("opacity", 0); }

// Draw the Legend 
// Link each shape to its corresponding company and color
function draw_legend(selector) 
{
  const items = d3.select(selector).selectAll("span").data(GROUPS).join("span");
  items.append("svg").attr("width", 14).attr("height", 14).style("width", "14px")
    .append("path").attr("transform", "translate(7,7)")
    .attr("d", g => d3.symbol(SHAPE[g], 70)()).attr("fill", g => COLOR[g]);
  items.append("text").text(g => g === "Misc" ? "Misc (Atari, Coleco, Mattel, Magnavox, NEC)" : g);
}

// Metric conversions for units since RAM runs from bytes to MB 
function format_MB(mb) 
{
  if (mb < 1 / 1024) return d3.format(",.0f")(mb * 1024 * 1024) + " bytes";
  if (mb < 1) return d3.format(",.3~f")(mb * 1024) + " KB";
  if (mb >= 1024) return d3.format(",.3~f")(mb / 1024) + " GB";
  return d3.format(",.3~f")(mb) + " MB";
}

//Same for CPU
function format_MHz(mhz) 
{ 
    return mhz >= 1000 ? d3.format(",.3~f")(mhz / 1000) + " GHz" 
    : d3.format(",.3~f")(mhz) + " MHz"; 
}
const formatMoney = d3.format("$,.0f");

// Add in tooltip text 
function tooltip_console(d) 
{
  return `<b>${d.name}</b><br>${d.company} · Gen ${d.generation} · ${d.year ?? "?"}<br>
    Units sold: ${d.units != null ? d.units + "M" : "n/a"}<br> 
    Price: ${d.price != null ? formatMoney(d.price) 
        : "n/a"}${d.priceAdjusted ? " (" + formatMoney(d.priceAdjusted) + " in " + BASE_YEAR + ")" : ""}<br>
    CPU: ${d.cpu != null ? format_MHz(d.cpu) : "none"} · RAM: ${d.ram != null ? format_MB(d.ram) : "none"}`;
}

// Create empty template to load in each chart from
function create_svg(selector, width, height, margin)
 {
  const svg = d3.select(selector).html("").append("svg").attr("viewBox", `0 0 ${width} ${height}`);
  return svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
}

// Timeline Chart 
function draw_timeline(consoles) 
{
  // Chart width and x-axis 
  const W = 1050, m = { top: 10, right: 20, bottom: 40, left: 70 };
  const w = W - m.left - m.right;
  const x = d3.scaleLinear().domain([1970, 2027]).range([0, w]);
  const ROW = 18;                                    
  const labelWidth = name => name.length * 6 + 14;  
  // Set chart labels 
  const items = consoles.filter(d => d.year && d.generation).sort((a, b) => a.year - b.year)
    .map(d => {
      const label = d.name.split(" / ")[0];
      const px = x(d.year), wd = labelWidth(label);
      // too close to the end of the chart 
      const flip = px + wd > w;      
      return { ...d, label, flip, start: flip ? px - wd : px - 6, end: flip ? px + 6 : px + wd };
    });
  // Stack one console per row
  const lanes = d3.range(1, 10).map(gen => {
    const rowsEnd = [];              // right edge of the last label in each row
    items.filter(d => d.generation === gen).forEach(d => {
      let r = rowsEnd.findIndex(end => end < d.start);
      if (r === -1) { r = rowsEnd.length; rowsEnd.push(0); }
      rowsEnd[r] = d.end; d.row = r;
    });
    return { gen, rows: Math.max(1, rowsEnd.length) };
  });

  // Create generation columns for each group of consoles 
  let top = 0;
  lanes.forEach(l => { l.top = top; l.height = l.rows * ROW + 14; top += l.height; });
  const h = top, H = h + m.top + m.bottom;
  const laneOf = gen => lanes[gen - 1];

  // Create chart background columns, generation labels, and axis
  const g = create_svg("#Timeline-Chart", W, H, m);
  g.selectAll(".lane").data(lanes).join("rect")
    .attr("x", 0).attr("width", w).attr("y", l => l.top).attr("height", l => l.height)
    .attr("fill", (l, i) => i % 2 ? "#181a24" : "#14161f");
  g.selectAll(".lane-label").data(lanes).join("text")
    .attr("x", -10).attr("y", l => l.top + l.height / 2 + 4).attr("text-anchor", "end")
    .attr("fill", "#7d8296").attr("font-size", 11).text(l => "Gen " + l.gen);
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`)
    .call(d3.axisBottom(x).tickFormat(d3.format("d")));
  g.append("text").attr("class", "axis-label").attr("x", w / 2).attr("y", h + 34)
    .attr("text-anchor", "middle").text("Release year");

  // Join one marker and label for each console 
  const dots = g.selectAll(".dot").data(items).join("g")
    .attr("transform", d => `translate(${x(d.year)},${laneOf(d.generation).top + 7 + d.row * ROW + ROW / 2})`)
    .on("mousemove", (e, d) => show_tooltip(e, tooltip_console(d))).on("mouseleave", hideTooltip);
  dots.append("path").attr("d", d => d3.symbol(SHAPE[d.group], 70)())
    .attr("fill", d => COLOR[d.group]).attr("stroke", "#14161f").attr("stroke-width", 1.5);
  dots.append("text").text(d => d.label)
    .attr("x", d => d.flip ? -9 : 9).attr("y", 4).attr("text-anchor", d => d.flip ? "end" : "start")
    .attr("fill", "#b4b8c8").attr("font-size", 10.5);
}

// Performance Chart Helpers 
// Metrics for each chart measurement 
const METRICS = 
{
  CPU: { field: "cpu", label: "CPU speed (MHz)", title: "CPU speed", format: format_MHz },
  RAM: { field: "ram", label: "RAM (MB)", title: "RAM", format: format_MB },
  Media: { field: "media", label: "Game media capacity (MB)", title: "Game media capacity", format: format_MB },
};

// Legend filter: which company the performance chart shows (null = all of them)
let perf_filter = null;

// Create dropdown chart buttons 
function setup_perf_chart(consoles) 
{
 // let metric = "CPU", scale = "log";
 // Prevent the chart from being redrawn in-game
  let metric = d3.select("#Metrics").property("value");
  let scale = d3.select("#btn-linear").classed("active") ? "linear" : "log";
  const redraw = () => draw_performance(consoles, metric, scale);
  d3.select("#Metrics").on("change", e => { metric = e.target.value; redraw(); });
  d3.select("#btn-log").on("click", () => { scale = "log"; setActive(); redraw(); });
  d3.select("#btn-linear").on("click", () => { scale = "linear"; setActive(); redraw(); });
  function setActive() {
    d3.select("#btn-log").classed("active", scale === "log");
    d3.select("#btn-linear").classed("active", scale === "linear");
  }
  // Click a company in the legend to only show its consoles, click it again to show all
  d3.select("#legend-performance").selectAll("span")
    .style("cursor", "pointer")
    .on("click", (event, group) => {
      perf_filter = perf_filter === group ? null : group;
      redraw();
    });
  redraw();
}

// Create tredline using Moore's Law trend 
// log2(num) = a + b * year , b = doublings per year 
function growth_trend(points) 
{
  const xs = points.map(p => p.year), ys = points.map(p => Math.log2(p.value));
  const mx = d3.mean(xs), my = d3.mean(ys);
  const b = d3.sum(xs, (x, i) => (x - mx) * (ys[i] - my)) / d3.sum(xs, x => (x - mx) ** 2);
  const a = my - b * mx;
  const ssRes = d3.sum(xs, (x, i) => (ys[i] - (a + b * x)) ** 2);
  const ssTot = d3.sum(ys, yv => (yv - my) ** 2);
  return { a, b, doubling_years: 1 / b, r2: 1 - ssRes / ssTot };
}

// Create the Performance Chart 
function draw_performance(consoles, metric, scale) 
{
  const M = METRICS[metric];
  d3.select("#performance-title").text(`Performance: ${M.title} by release year`);

  // Chart fills the width of its box so the text shows at full size
  const box_width = d3.select("#Performance-Chart").node().clientWidth;
  const W = Math.max(600, box_width || 1050), H = 480, m = { top: 10, right: 30, bottom: 52, left: 92 };
  const w = W - m.left - m.right, h = H - m.top - m.bottom;
  const g = create_svg("#Performance-Chart", W, H, m);

  // Consoles without are certian value (CPU) are leftout of the chart 
  const all_points = consoles.filter(d => d.year && d[M.field] > 0).map(d => ({ ...d, value: d[M.field] }));
  // Only show the company picked in the legend
  const points = all_points.filter(d => !perf_filter || d.group === perf_filter);
  // Fade out the companies that are hidden
  d3.select("#legend-performance").selectAll("span")
    .style("opacity", group => !perf_filter || group === perf_filter ? 1 : 0.35);
  // No consoles to show, display a message instead of an empty chart
  if (points.length === 0) {
    const message = perf_filter
      ? `No ${perf_filter} consoles with ${M.title} data yet. Click ${perf_filter} in the legend again to show every company.`
      : `No ${M.title} data yet: collect consoles to fill this chart.`;
    d3.select("#Performance-Chart").html(`<p class="notes">${message}</p>`);
    d3.select("#performance-notes").text("");
    return;
  }
  const x = d3.scaleLinear().domain([1970, 2027]).range([0, w]);
  // Axis uses every company so it stays the same when filtering
  const extent = d3.extent(all_points, p => p.value);
  const y = scale === "log"
    ? d3.scaleLog().domain([extent[0] / 2, extent[1] * 2]).range([h, 0])
    : d3.scaleLinear().domain([0, extent[1] * 1.05]).range([h, 0]);

  //  Create Log-scale ticks
  // Measure about how many units on each scale for linear and log 
  const [lo, hi] = y.domain();
  const yTicks = scale === "linear" ? y.ticks(6)
    : M.field === "cpu" ? y.ticks().filter(t => Math.log10(t) % 1 === 0)
    : d3.range(-20, 21, 5).map(k => 2 ** k).filter(t => t >= lo && t <= hi);
  g.append("g").attr("class", "grid").call(d3.axisLeft(y).tickValues(yTicks).tickSize(-w).tickFormat(""));
  g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickValues(yTicks).tickFormat(M.format));
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`)
    .call(d3.axisBottom(x).tickFormat(d3.format("d")));
  g.append("text").attr("class", "axis-label").attr("x", w / 2).attr("y", h + 44)
    .attr("text-anchor", "middle").text("Release year");
  g.append("text").attr("class", "axis-label").attr("transform", "rotate(-90)")
    .attr("x", -h / 2).attr("y", -76).attr("text-anchor", "middle")
    .text(M.label + (scale === "log" ? ", log scale" : ""));
  // Larger axis text so it's easier to read
  g.selectAll(".axis text").style("font-size", "14px");
  g.selectAll(".axis-label").style("font-size", "15px");

    // Draw Growth trendline
  // Game mod:  A line needs at least 3 consoles from 2 or more different years
  const hasTrend = points.length >= 3 && new Set(points.map(p => p.year)).size >= 2;
  const t = growth_trend(points);
  const [x0, x1] = d3.extent(points, p => p.year);
  if (hasTrend) {
    const trend = d3.range(x0, x1 + 0.5, 0.5).map(yr => [x(yr), y(2 ** (t.a + t.b * yr))]);
    g.append("path").attr("d", d3.line()(trend)).attr("fill", "none")
      .attr("stroke", "#f5c542").attr("stroke-width", 2).attr("stroke-dasharray", "6 5");
    d3.select("#performance-notes").text(
      `Trend: ${perf_filter ? perf_filter + " " : ""}${M.title} doubled about every ${t.doubling_years.toFixed(1)} years ` +
      `(R² = ${t.r2.toFixed(2)}, ${points.length} consoles).`);
  } else {
    d3.select("#performance-notes").text("Collect at least 3 consoles from different years to see the trendline.");
  }
  
  // Find each dot's spot on screen.
  // Dots that land on top of each other are moved left and right to avoid overlap.
  points.forEach(p => { p.sx = x(p.year); p.sy = y(p.value); });
  // groups of dots that overlap
  const clusters = [];                             
  points.slice().sort((a, b) => a.sx - b.sx).forEach(p => {
    const c = clusters.find(c => Math.abs(c[0].sx - p.sx) < 12 && Math.abs(c[0].sy - p.sy) < 12);
    if (c) c.push(p); else clusters.push([p]);
  });
  clusters.forEach(c => c.forEach((p, i) => { p.sx += (i - (c.length - 1) / 2) * 14; }));
  g.selectAll(".pt").data(points).join("path")
    .attr("transform", d => `translate(${d.sx},${d.sy})`)
    .attr("d", d => d3.symbol(SHAPE[d.group], 130)())
    .attr("fill", d => COLOR[d.group]).attr("stroke", "#14161f").attr("stroke-width", 2)
    .on("mousemove", (e, d) => show_tooltip(e, tooltip_console(d))).on("mouseleave", hideTooltip);

  // Label the consoles without letting labels overlap
  // Best-selling consoles are displayed most prominenetly 
  const placed = [];                                   
  const overlaps = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
  // Every dot is taken space
  points.forEach(p => placed.push({ x1: p.sx - 8, y1: p.sy - 8, x2: p.sx + 8, y2: p.sy + 8 }));
  // The dashed trend line 
  const trendBoxes = !hasTrend ? [] : d3.range(x0, x1, 0.1).map(yr => {
    const tx = x(yr), ty = y(2 ** (t.a + t.b * yr));
    return { x1: tx - 2, y1: ty - 2, x2: tx + 2, y2: ty + 2 };
  });

  // Measure each name's real width in pixels with a hidden text element
  const measure = g.append("text").attr("font-size", 13).attr("opacity", 0);
  const textWidth = str => measure.text(str).node().getComputedTextLength();

  const labels = [];
  const clusterUnits = c => d3.sum(c, p => p.units || 0);
  clusters.slice().sort((a, b) => clusterUnits(b) - clusterUnits(a)).forEach(c => {
    // Dots sharing a spot share one label
    const name = c.map(p => p.name.split(" / ")[0].split(" (")[0]).join(" & ");
    const wd = textWidth(name) + 2, ht = 15;
    const left = d3.min(c, p => p.sx), right = d3.max(c, p => p.sx);
    const mid = (left + right) / 2, py = c[0].sy;
    // Try to find spot on the chart 
    const spots = [
      [right + 11, py + 5, "start"], [left - 11, py + 5, "end"],
      [mid, py - 13, "middle"], [mid, py + 23, "middle"],
      [right + 7, py - 11, "start"], [left - 7, py - 11, "end"],
      [right + 7, py + 21, "start"], [left - 7, py + 21, "end"],
       // For more crowded areas place a little farther above or below
      [mid, py - 27, "middle"], [mid, py + 37, "middle"],
    ];
    
    // 1st try avoid the trend line
    // 2nd try crossing the trend line is permitted 
    for (const avoidLine of [true, false]) {
      for (const [lx, ly, anchor] of spots) {
        const bx = anchor === "start" ? lx : anchor === "end" ? lx - wd : lx - wd / 2;
        const box = { x1: bx, y1: ly - ht + 2, x2: bx + wd, y2: ly + 3 };
        const inside = box.x1 >= 0 && box.x2 <= w + m.right && box.y1 >= -m.top && box.y2 <= h;  
        const hitsLine = avoidLine && trendBoxes.some(b => overlaps(box, b));
        if (inside && !hitsLine && !placed.some(b => overlaps(box, b))) {
          placed.push(box);
          labels.push({ name, lx, ly, anchor });
          return;                                         
        }
      }
    }
    // If no spot found, don't display the label but console icon still displays 
  });
  measure.remove();                                      // done measuring

  g.selectAll(".lbl").data(labels).join("text")
    .attr("x", d => d.lx).attr("y", d => d.ly).attr("text-anchor", d => d.anchor)
    .attr("fill", "#eceef5").attr("font-size", 13).attr("paint-order", "stroke")
    .attr("stroke", "#181f3d").attr("stroke-width", 3).attr("pointer-events", "none")
    .text(d => d.name);
}

// Create price chart 
// Use dumbell shape to reflect inflation-adjusted price changes over time
function draw_price(consoles) 
{
  const data = consoles.filter(d => d.price != null && d.priceAdjusted != null).sort((a, b) => a.year - b.year);
  // Game mod: collect at least one console to see the price chart 
    if (data.length === 0) {
    d3.select("#chart-price").html(`<p class="notes">No prices found yet: collect consoles to fill this chart.</p>`);
    return;
  }
  // Chart Sizes and Margins
  const row = 20, m = { top: 10, right: 40, bottom: 44, left: 210 };
  const W = 1050, H = data.length * row + m.top + m.bottom;
  const w = W - m.left - m.right, h = H - m.top - m.bottom;
  const g = create_svg("#chart-price", W, H, m);

 // Price Scale 
  const x = d3.scaleLinear().domain([0, d3.max(data, d => d.priceAdjusted) * 1.05]).range([0, w]).nice();
  const y = d3.scaleBand().domain(data.map(d => d.name)).range([0, h]).padding(0.3);

  g.append("g").attr("class", "grid").attr("transform", `translate(0,${h})`)
    .call(d3.axisBottom(x).tickSize(-h).tickFormat(""));
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`).call(d3.axisBottom(x).tickFormat(formatMoney));
  g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickFormat(n => {
    const d = data.find(c => c.name === n); return `${n.split(" / ")[0]} (${d.year})`;
  }));
  // Show dollar amount for scale 
  g.append("text").attr("class", "axis-label").attr("x", w / 2).attr("y", h + 38)
    .attr("text-anchor", "middle").text(`US price (dollars) — filled dot in ${BASE_YEAR} dollars`);

 // Move one row per console and draw the dumbell shape for each console
  const rows = g.selectAll(".row").data(data).join("g")
    .attr("transform", d => `translate(0,${y(d.name) + y.bandwidth() / 2})`)
    .on("mousemove", (e, d) => show_tooltip(e,
      `<b>${d.name}</b><br>Launch price: ${formatMoney(d.price)} (${d.year})<br>In ${BASE_YEAR} dollars: ${formatMoney(d.priceAdjusted)}`))
    .on("mouseleave", hideTooltip);
// Draw chart dots and tooltop and price line 
  rows.append("rect").attr("x", 0).attr("width", w).attr("y", -row / 2).attr("height", row).attr("fill", "transparent");
  rows.append("line").attr("x1", d => x(d.price)).attr("x2", d => x(d.priceAdjusted))
    .attr("stroke", "#7d8296").attr("stroke-width", 2);
  rows.append("circle").attr("cx", d => x(d.price)).attr("r", 5)
    .attr("fill", "#14161f").attr("stroke", "#b4b8c8").attr("stroke-width", 2);
  rows.append("circle").attr("cx", d => x(d.priceAdjusted)).attr("r", 5.5).attr("fill", d => COLOR[d.group]);
}

// Create chart for popularity of each company through the different eras 
// Shows how impactful each console was during its generation and market shift
function draw_popular(consoles) 
{
  // Sum up units sold per generation and company group
  const by_generation = d3.range(1, 10).map(gen => {
    const row = { generation: gen };
    GROUPS.forEach(grp => {
      row[grp] = d3.sum(consoles.filter(d => d.generation === gen && d.group === grp), d => d.units || 0);
    });
    row.total = d3.sum(GROUPS, grp => row[grp]);
    return row;
  });
  // Game mod: must find at least one console to see the popularity chart
    if (d3.sum(by_generation, d => d.total) === 0) 
    {
    d3.select("#chart-share").html(`<p class="notes">No console sales found yet: collect consoles to fill this chart.</p>`);
    return;
    }
  // Work out console order
  const series = d3.stack().keys(GROUPS)(by_generation);
  // Chart scale 
  const W = 1050, H = 420, m = { top: 24, right: 20, bottom: 44, left: 70 };
  const w = W - m.left - m.right, h = H - m.top - m.bottom;
  const g = create_svg("#chart-share", W, H, m);
  const x = d3.scaleBand().domain(by_generation.map(d => d.generation)).range([0, w]).padding(0.25);
  const y = d3.scaleLinear().domain([0, d3.max(by_generation, d => d.total)]).range([h, 0]).nice();

  // Format Chart Grid and axis 
  g.append("g").attr("class", "grid").call(d3.axisLeft(y).ticks(6).tickSize(-w).tickFormat(""));
  g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(6).tickFormat(v => v + "M"));
  g.append("g").attr("class", "axis").attr("transform", `translate(0,${h})`)
    .call(d3.axisBottom(x).tickFormat(gen => "Gen " + gen));
  g.append("text").attr("class", "axis-label").attr("transform", "rotate(-90)")
    .attr("x", -h / 2).attr("y", -52).attr("text-anchor", "middle").text("Units sold (millions)");

 // Draw stacked bar chart for each generation and company group
  g.selectAll(".layer").data(series).join("g").attr("fill", s => COLOR[s.key])
    .selectAll("rect").data(s => s.map(d => ({ ...d, key: s.key }))).join("rect")
    .attr("x", d => x(d.data.generation)).attr("width", x.bandwidth())
    .attr("y", d => y(d[1])).attr("height", d => Math.max(0, y(d[0]) - y(d[1]) - 2)) 
    .on("mousemove", (e, d) => {
      const units = d[1] - d[0];
      const names = consoles.filter(c => c.generation === d.data.generation && c.group === d.key).map(c => c.name).join(", ");
      show_tooltip(e, `<b>Gen ${d.data.generation} · ${d.key}</b><br>${units.toFixed(1)}M units ` +
        `(${(units / d.data.total * 100).toFixed(0)}% of the generation)<br>${names}`);
    })
    .on("mouseleave", hideTooltip);

  // Place total on top of each bar
  g.selectAll(".total").data(by_generation).join("text")
    .attr("x", d => x(d.generation) + x.bandwidth() / 2).attr("y", d => y(d.total) - 6)
    .attr("text-anchor", "middle").attr("fill", "#b4b8c8").attr("font-size", 11)
    .text(d => d.total ? d.total.toFixed(0) + "M" : "");
}