import { archiveCompletedDays, currentSourceNames, landingNames, utcDate } from "./_analytics.js";

export async function onRequestGet({request,env,waitUntil}) {
  const url = new URL(request.url);
  const team = env.BAR_ACCESS_TEAM?.trim().replace(/\/$/, "");
  const aud = env.BAR_ACCESS_AUD?.trim();
  const account = env.BAR_CF_ACCOUNT?.trim();
  const token = env.BAR_ANALYTICS_READ_TOKEN?.trim();
  const headers={
    "Content-Type":"text/html; charset=utf-8", "Cache-Control":"private, no-store",
    "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    "Referrer-Policy":"no-referrer", "X-Content-Type-Options":"nosniff", "X-Robots-Tag":"noindex, nofollow",
  };
  const reply=(body,status=200)=>new Response(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Insights · The Home Bar</title>
  <style>
    :root {
      --paper: #fff;
      --ink: #111;
      --muted: #5e5b55;
      --line: #c6c4bc;
      --card: #f6f5f3;
      --plate: #eeece6;
      font: 100%/1.4 "Helvetica Neue", Helvetica, Arial, sans-serif;
      color: var(--ink);
      background: var(--paper);
      font-synthesis: none;
    }
    * { box-sizing: border-box; }
    body, h1, h2, p, dl, dd { margin: 0; }
    main { width: min(1200px, 91%); margin-inline: auto; padding-bottom: 44px; }
    header {
      display: flex;
      align-items: center;
      min-height: 78px;
      border-bottom: 1px solid var(--ink);
    }
    header a { font-size: clamp(1.42rem, 2.5vw, 2rem); font-weight: 700; letter-spacing: -.065em; line-height: 1.1; text-decoration: none; }
    a { color: inherit; }
    a:focus-visible, summary:focus-visible { outline: 2px solid #4f54a1; outline-offset: 3px; }
    .pagehead { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 20px; padding-block: 18px 8px; }
    h1 { font-size: clamp(2rem, 4.8vw, 2.85rem); line-height: 1.05; letter-spacing: -.067em; }
    h2 { font-size: 1.25rem; font-weight: 650; letter-spacing: -.045em; }
    nav { display: flex; gap: 18px; }
    nav a { display: inline-flex; align-items: center; min-height: 44px; text-decoration: none; white-space: nowrap; font-size: .9rem; }
    nav a[aria-current] { font-weight: 700; text-decoration: underline; text-underline-offset: .45em; text-decoration-thickness: 2px; }
    .period, .message, .chart-dates, caption { color: var(--muted); }
    .period, .note { font-size: .82rem; }
    .period-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 12px; }
    .end-picker { display: flex; gap: 8px; align-items: baseline; font-size: .82rem; }
    .end-picker input, .end-picker button { color: inherit; font: inherit; background: var(--paper); border: 1px solid var(--line); padding: 3px 5px; min-height: 32px; }
    .end-picker button { cursor: pointer; }
    .sources-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; padding-block: 12px; }
    .sources-grid h3 { margin: 0 0 4px; font-size: .9rem; }
    .sources-grid dl > div { display: flex; justify-content: space-between; gap: 8px; border-top: 1px solid var(--line); padding-block: 5px; font-size: .85rem; }
    .message { margin-top: 8px; }
    .overview { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 8px; margin-block: 14px; }
    .overview nav:first-child { display: grid; }
    .overview .spotlight { display: grid; grid-template-columns: minmax(0, 1fr) minmax(45px, 35%); align-items: end; gap: 6px; padding: 10px 13px; border: 1px solid var(--ink); border-radius: 8px; background: var(--ink); color: #fff; white-space: normal; }
    .spotlight[aria-current], .spotlight:hover { text-decoration: none; }
    .spotlight[aria-current] .spotlight-label { text-decoration: underline; text-underline-offset: .3em; }
    .spotlight-copy { display: grid; gap: 3px; min-width: 0; }
    .spotlight-copy strong { font-size: clamp(1.45rem, 3vw, 2.35rem); line-height: 1; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
    .spotlight-label { font-size: .82rem; }
    .spotlight .change { color: var(--plate); font-size: .72rem; }
    .mini { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); align-items: end; gap: 1px; height: 34px; padding-bottom: 2px; border-bottom: 1px solid #fff6; }
    .mini span { height: var(--height); background: var(--plate); }
    .activity { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; border-block: 1px solid var(--line); }
    .activity .metric { grid-template-columns: minmax(0, 1fr) auto minmax(70px, 26%); align-items: center; min-height: 35px; gap: 8px; background: none; padding: 4px 10px; white-space: normal; }
    .activity .metric { border-radius: 0; }
    .activity .metric + .metric { border-top-color: var(--line); }
    .activity .metric strong { font-size: .95rem; }
    .activity .change { text-align: right; }
    .activity .metric[aria-current] { background: var(--plate); text-decoration: none; }
    .activity .metric[aria-current] > span:first-child { text-decoration: underline; text-underline-offset: .3em; }
    .activity .metric:hover { background: var(--card); }
    .totals { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin-block: 14px; gap: 5px; }
    .metric {
      display: grid;
      align-content: start;
      gap: 3px;
      min-width: 0;
      border: 1px solid transparent;
      border-radius: 8px;
      padding: 9px 11px;
      background: var(--card);
      text-decoration: none;
    }
    .metric:hover, .totals .metric[aria-current] { border-color: var(--ink); text-decoration: none; }
    .metric span, .comparison, .chart-dates, .scale, .more summary, .daily summary { color: var(--muted); }
    .metric span { font-size: .81rem; }
    .metric .change { font-size: .74rem; }
    .metric strong { font-size: clamp(1.2rem, 3vw, 1.7rem); line-height: 1; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
    .trend { border-radius: 12px; background: var(--card); padding: 14px 16px 10px; }
    .comparison { margin-top: 3px; font-size: .82rem; }
    .key { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin-top: 10px; font-size: .78rem; }
    .key span { display: inline-flex; align-items: center; gap: 6px; }
    .key span::before { content: ""; width: 18px; border-top: 2px solid var(--ink); }
    .key .prior::before { border-top: 2px dashed #6b675e; }
    .chart { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 8px; }
    .chart-readout {
      grid-column: 2;
      display: grid;
      grid-template-columns: repeat(var(--days), minmax(0, 1fr));
      align-content: end;
      position: relative;
      min-height: 42px;
    }
    .readout { display: none; position: absolute; inset-inline: 0; bottom: 5px; font-size: .76rem; line-height: 1.25; }
    .readout strong { margin-inline-end: 6px; }
    .day { cursor: crosshair; position: relative; }
    .day input { position: absolute; opacity: 0; }
    .day::after { content: ""; position: absolute; inset: 0; pointer-events: none; }
    .day:has(input:checked)::after, .day:hover::after { background: #1111; }
    .day:focus-within { outline: 2px solid #4f54a1; outline-offset: -2px; z-index: 1; }
    .picker { display: grid; grid-template-columns: repeat(var(--days), minmax(0, 1fr)); position: absolute; inset: 0; }
    .scale { display: flex; flex-direction: column; justify-content: space-between; font-size: .72rem; text-align: right; line-height: 0; padding-block: 1px; }
    .plot { position: relative; height: clamp(98px, 19vh, 164px); border-block: 1px solid var(--line); }
    .gridlines, .fill, .line { position: absolute; inset: 0; pointer-events: none; }
    .gridlines { display: flex; flex-direction: column; justify-content: space-evenly; }
    .gridlines span { border-bottom: 1px solid var(--line); }
    .fill { background: var(--plate); }
    .line { background: var(--ink); }
    .line.previous { background: #6b675e; mask-image: repeating-linear-gradient(90deg, #000 0 5px, transparent 5px 8px); }
    .chart-dates { grid-column: 2; display: flex; justify-content: space-between; font-size: .72rem; }
    summary { cursor: pointer; min-height: 44px; list-style: none; }
    summary::-webkit-details-marker { display: none; }
    :is(.daily, .more) > summary { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-weight: 650; letter-spacing: -.024em; }
    :is(.daily, .more) > summary::after { content: "+"; font: 400 1.2rem Arial, sans-serif; }
    :is(.daily, .more)[open] > summary::after { content: "−"; }
    .daily, .more { border-top: 1px solid var(--line); margin-top: 10px; }
    table { border-collapse: collapse; width: 100%; font-size: .8rem; }
    th, td { padding: 5px 4px; text-align: left; border-top: 1px solid var(--line); }
    td { font-variant-numeric: tabular-nums; }
    .note { margin-top: 8px; color: var(--muted); }
    @media (max-width: 540px) {
      header { min-height: 64px; }
      header a { font-size: 1.24rem; }
      .pagehead { padding-block: 12px 3px; }
      nav { gap: 12px; }
      nav a { font-size: .81rem; }
      .overview { grid-template-columns: 1fr; margin-block: 10px; gap: 5px; }
      .overview .spotlight { padding: 7px 10px; }
      .spotlight-copy { grid-template-columns: auto minmax(0, 1fr); align-items: baseline; gap: 0 8px; }
      .spotlight-copy .change { grid-column: 1 / -1; }
      .mini { height: 25px; }
      .activity .metric { min-height: 31px; }
      .totals { margin-block: 10px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .metric { padding: 6px 8px; gap: 2px; }
      .metric span, .metric .change { font-size: .7rem; }
      .trend { padding-inline: 10px; }
    }
    .metric-guide { position: relative; width: max-content; margin: 8px 0 0 auto; }
    .metric-guide > summary { display: grid; place-items: center; width: 44px; padding: 0; color: var(--ink); }
    .info-icon {
      display: grid;
      place-items: center;
      width: 16px;
      height: 16px;
      border: 1px solid currentColor;
      border-radius: 50%;
      font-size: .7rem;
      line-height: 1;
      font-weight: 700;
    }
    .guide-content {
      display: none;
      position: absolute;
      inset-inline-end: 0;
      inset-block-end: 100%;
      z-index: 2;
      width: min(26rem, 91vw);
      max-height: 70vh;
      overflow: auto;
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 12px 16px;
      font-size: .86rem;
    }
    .metric-guide[open] .guide-content { display: block; }
    @supports selector(details::details-content) {
      .metric-guide:not([open]):has(summary:focus-visible)::details-content { content-visibility: visible; }
      .metric-guide:not([open]):has(summary:focus-visible) .guide-content { display: block; }
      @media (hover: hover) {
        .metric-guide:not([open]):hover::details-content { content-visibility: visible; }
        .metric-guide:not([open]):hover .guide-content { display: block; }
      }
    }
    .guide-content p { color: var(--muted); margin-bottom: 8px; }
    .guide-content dt { font-weight: 700; }
    .guide-content dd { margin-top: 2px; }
    .guide-content dl > div { padding-block: 8px; border-top: 1px solid var(--line); }
  </style>
</head>
<body>
  <main>
    <header><a href="/">The Home · Bar</a></header>
    ${body}
  </main>
</body>
</html>`,{status,headers});

  const message=(copy,status)=>reply(`<div class="pagehead"><h1>Insights</h1></div><p class="message">${copy}</p>`,status);

  if (url.origin !== "https://thehome.bar") {
    return message("Open Insights at thehome.bar.",403);
  }

  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team ?? "") || !/^[a-f0-9]{64}$/i.test(aud ?? "")) {
    return message("Insights sign-in settings are incomplete.",503);
  }

  const assertion = request.headers.get("Cf-Access-Jwt-Assertion")?.trim();
  const accessCookie = request.headers.get("Cookie")?.split(";")
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith("CF_Authorization="));
  const accessToken = assertion || accessCookie?.slice("CF_Authorization=".length);
  if (!(await authorize(accessToken,team,aud))) {
    return message(accessToken
      ? "Insights could not verify your Cloudflare Access session."
      : "Cloudflare Access sign-in is required.",403);
  }

  if (!/^[a-f0-9]{32}$/i.test(account ?? "") || !token) {
    return message("Insights is signed in, but its analytics settings are incomplete.",503);
  }

  const days = [7, 30, 90].find(range => String(range) === url.searchParams.get("days")) ?? 7;
  const now = new Date();
  const today = utcDate(now, 0);
  const liveFrom = utcDate(now, -87);
  const requested = url.searchParams.get("end") ?? "";
  const parsed = new Date(requested + "T00:00:00Z");
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(requested) && Number.isFinite(+parsed) &&
    utcDate(parsed, 0) === requested && requested <= today;
  try {
    const db = env.BAR_ANALYTICS_ARCHIVE;
    let archiveStart;
    if (db) {
      try {
        archiveStart = (await db.prepare("SELECT MIN(day) AS earliest FROM analytics_daily").first())?.earliest;
      } catch {
        console.error("Insights archive is unavailable");
      }
    }
    const minDate = archiveStart && archiveStart < liveFrom ? archiveStart : liveFrom;
    const end = valid && requested >= minDate ? parsed : now;
    const start = utcDate(end, 1 - 2 * days);
    const query = `SELECT toDate(timestamp) AS day, blob1 AS event, blob2 AS source, blob3 AS landing,
      SUM(_sample_interval * double1) AS total FROM home_bar_events
      WHERE timestamp >= toDateTime('${liveFrom} 00:00:00', 'UTC')
      GROUP BY day, event, source, landing ORDER BY day FORMAT JSON`;
    const result = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/analytics_engine/sql`, {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(8000),
      headers: {Authorization: `Bearer ${token}`, "Content-Type": "text/plain"}, body: query,
    });
    if (!result.ok) return message("Counts are unavailable. Check the analytics token and try again.",502);
    const {data} = await result.json();
    if (!Array.isArray(data)) throw new Error("Missing count data");
    let archived = [];
    if (db) {
      waitUntil(archiveCompletedDays(db, data, utcDate(now, -1))
        .catch(() => console.error("Insights archive backfill failed")));
      if (archiveStart && start < liveFrom) {
        const result = await db.prepare(
          "SELECT day, event, source, landing, total FROM analytics_daily WHERE day >= ? AND day < ? ORDER BY day",
        ).bind(start, liveFrom).all();
        archived = result.results;
      }
    }
    const earliest = [archiveStart, data[0]?.day, today].filter(Boolean).sort()[0];
    return reply(report([...archived, ...data], days, end, url.searchParams.get("metric"), {
      earliest, today, minDate,
    }));
  } catch {
    return message("Counts are temporarily unavailable. Refresh to try again.",502);
  }
}

async function authorize(token,team,aud) {
  if(!token || token.length>12000) return false;
  try {
    const parts=token.split(".");
    if(parts.length!==3) return false;
    const [header,claims,signature]=parts;
    const decode=value=>Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")),char=>char.charCodeAt(0));
    const json=value=>JSON.parse(new TextDecoder().decode(decode(value)));
    const {alg,kid}=json(header);
    const payload=json(claims);
    const now=Date.now()/1000;
    if(alg!=="RS256" || typeof kid!=="string" || payload.iss!==team || typeof payload.email!=="string" ||
       !Array.isArray(payload.aud) || !payload.aud.includes(aud) || !Number.isFinite(payload.exp) ||
       payload.exp<=now || (payload.nbf!==undefined && (!Number.isFinite(payload.nbf)||payload.nbf>now))) return false;
    const result=await fetch(`${team}/cdn-cgi/access/certs`,{redirect:"manual",signal:AbortSignal.timeout(5000)});
    if(!result.ok) return false;
    const {keys}=await result.json();
    const jwk=keys.find(key=>key.kid===kid && key.kty==="RSA");
    if(!jwk) return false;
    const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decode(signature),new TextEncoder().encode(`${header}.${claims}`));
  } catch {
    return false;
  }
}

function report(rows, days, now, selected, coverage) {
  const labels = {
    visit: "Page loads",
    bottle_added: "Bottles added",
    cocktail_saved: "Cocktails saved",
    menu_published: "Menus published",
    guest_menu_opened: "Guest menus opened",
    custom_cocktail_created: "Custom cocktails",
    menu_saved: "Named menus saved",
    backup_restored: "Backups restored",
  };
  const metric = Object.hasOwn(labels, selected) ? selected : "visit";
  const dates = Array.from({length: 2 * days}, (_, i) => utcDate(now, 1 - 2 * days + i));
  const from = dates[days];
  const through = dates.at(-1);
  const counts = new Map();
  for (const {day, event, total} of rows) {
    const amount = Number(total);
    if (dates.includes(day) && Object.hasOwn(labels, event) && Number.isFinite(amount) && amount >= 0) {
      counts.set(day + event, (counts.get(day + event) ?? 0) + amount);
    }
  }
  const value = (day, event) => Math.round(counts.get(day + event) ?? 0);
  const sum = (period, event) => period.reduce((total, day) => total + value(day, event), 0);
  const currentDates = dates.slice(days);
  const previousDates = dates.slice(0, days);
  const current = currentDates.map(day => day < coverage.earliest ? null : value(day, metric));
  const previous = previousDates.map(day => day < coverage.earliest ? null : value(day, metric));
  const number = new Intl.NumberFormat("en");
  const formatDate = new Intl.DateTimeFormat("en", {month: "short", day: "numeric", timeZone: "UTC"});
  const short = day => formatDate.format(new Date(day));
  const href = (range, event) => `/insights?days=${range}&amp;metric=${event}${through === coverage.today ? "" : "&amp;end=" + through}`;
  const ranges = [7, 30, 90].map(range => `<a href="${href(range, metric)}"${days === range ? ' aria-current="page"' : ""}>${range} days</a>`).join("");
  const metricStats = event => {
    const total = sum(currentDates, event);
    const before = sum(previousDates, event);
    const delta = total - before;
    const difference = previousDates[0] < coverage.earliest ? "Prior incomplete" : delta === 0 ? (total === 0 ? "No events" : "No change") : `${delta > 0 ? "+" : "−"}${number.format(Math.abs(delta))} vs prior`;
    return {total, difference};
  };
  const cards = entries => entries.map(([event, label]) => {
    const {total, difference} = metricStats(event);
    return `<a class="metric" href="${href(days, event)}"${event === metric ? ' aria-current="page"' : ""}>
      <span>${label}</span><strong>${number.format(total)}</strong><span class="change">${difference}</span>
    </a>`;
  }).join("");

  const chartSize = days === 90 ? 7 : 1;
  const groups = Math.ceil(days / chartSize);
  const bucket = values => Array.from({length: groups}, (_, i) => {
    const slice = values.slice(i * chartSize, (i + 1) * chartSize);
    return slice.every(value => value === null) ? null : slice.reduce((total, value) => total + (value ?? 0), 0);
  });
  const currentTrend = bucket(current);
  const previousTrend = bucket(previous);
  const step = Math.max(1, Math.ceil(Math.max(0, ...currentTrend, ...previousTrend) / 4));
  const display = amount => amount === null ? "—" : number.format(amount);
  const x = i => 100 * (i + 0.5) / groups;
  const point = (values, i, offset = 0) =>
    `${x(i)}% ${Math.min(100, Math.max(0, 99 - 98 * values[i] / (4 * step) + offset))}%`;
  const series = (values, name) => {
    const indexes = values.flatMap((value, i) => value === null ? [] : [i]);
    if (indexes.length === 0) return "";
    const first = indexes[0];
    const last = indexes.at(-1);
    const upper = indexes.map(i => point(values, i, -0.75));
    if (indexes.length === 1) upper.push(`${x(first) + 0.4}% ${upper[0].split(" ")[1]}`);
    const trace = upper.concat([...indexes].reverse().map(i => point(values, i, 0.75))).join(",");
    const area = [`${x(first)}% 100%`, ...indexes.map(i => point(values, i)), `${x(last)}% 100%`].join(",");
    return `${name ? "" : '<div class="fill" style="clip-path:polygon(' + area + ')"></div>'}
      <div class="line ${name}" style="clip-path:polygon(${trace})"></div>`;
  };
  const bucketDate = (dates, i) => {
    const first = dates[i * chartSize];
    const last = dates[Math.min((i + 1) * chartSize, dates.length) - 1];
    return first === last ? short(first) : `${short(first)}–${short(last)}`;
  };
  const readouts = currentTrend.map((count, i) =>
    `<div class="readout" id="day-${i}"><strong>${bucketDate(currentDates, i)} · ${display(count)}</strong>
      ${bucketDate(previousDates, i)} · ${display(previousTrend[i])} prior</div>`).join("");
  const selectors = currentTrend.map((_, i) =>
    `<label class="day" id="point-${i}"><input type="radio" name="chart-day" aria-labelledby="day-${i}"${i === groups - 1 ? " checked" : ""}></label>`).join("");
  const readoutRules = currentTrend.map((_, i) =>
    `.chart:has(#point-${i}:hover) #day-${i}, .chart:has(#point-${i} input:checked):not(:has(.day:hover)) #day-${i} { display:block; }`).join("");
  const ticks = [4, 3, 2, 1, 0].map(tick => `<span>${number.format(tick * step)}</span>`).join("");
  const entries = currentDates.map((day, i) =>
    `<tr><th scope="row">${short(day)}</th><td>${display(current[i])}</td><td>${short(previousDates[i])}</td><td>${display(previous[i])}</td></tr>`).join("");
  const sources = new Map();
  const landings = new Map();
  for (const row of rows) {
    if (row.event !== "visit" || row.day < from || row.day > through || !Object.hasOwn(currentSourceNames, row.source)) continue;
    const count = Number(row.total);
    if (!Number.isFinite(count) || count <= 0) continue;
    sources.set(row.source, (sources.get(row.source) ?? 0) + count);
    if (Object.hasOwn(landingNames, row.landing)) landings.set(row.landing, (landings.get(row.landing) ?? 0) + count);
  }
  const ranked = (values, names) => [...values.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([key, total]) => `<div><dt>${names[key]}</dt><dd>${number.format(total)}</dd></div>`).join("");
  const sourcesMarkup = sources.size
    ? `<div class="sources-grid"><div><h3>Sources</h3><dl>${ranked(sources, currentSourceNames)}</dl></div>
        <div><h3>Landing pages</h3><dl>${ranked(landings, landingNames)}</dl></div></div>`
    : '<p class="note">No source data was recorded for these dates. Source history begins when collection was added.</p>';
  const metrics = Object.entries(labels);
  const definitions = {
    visit: "Loads of The Home Bar, including refreshes and repeat visits.",
    bottle_added: "New bottles added to a bar. Edits to existing bottles do not count.",
    cocktail_saved: "Cocktails added to Saved using the heart. Removing a favorite does not subtract from this total.",
    custom_cocktail_created: "New custom recipes created and saved. Edits to existing recipes do not count.",
    menu_published: "Guest menus published, including when an updated menu is published again.",
    guest_menu_opened: "Opens of a guest menu. Repeat opens can count again.",
    menu_saved: "Named copies of a menu saved for later.",
    backup_restored: "Backups successfully restored.",
  };
  const guideEntries = metrics.map(([event, label]) =>
    `<div><dt>${label}</dt><dd>${definitions[event]}</dd></div>`).join("");
  const traffic = metricStats("visit");
  const loads = bucket(currentDates.map(day => value(day, "visit")));
  const maxLoads = Math.max(1, ...loads);
  const trafficBars = loads.map(total => `<span style="--height:${100 * total / maxLoads}%"></span>`).join("");
  const trafficCard = `<a class="spotlight" href="${href(days, "visit")}"${metric === "visit" ? ' aria-current="page"' : ""}>
    <span class="spotlight-copy">
      <span class="spotlight-label">Page loads</span><strong>${number.format(traffic.total)}</strong>
      <span class="change">${traffic.difference}</span>
    </span>
    <span class="mini" aria-hidden="true">${trafficBars}</span>
  </a>`;
  return `<div class="pagehead">
    <h1>Insights</h1><nav aria-label="Date range">${ranges}</nav>
  </div>
  <div class="period-row">
    <p class="period">${short(from)}–${short(through)} · UTC</p>
    <form action="/insights" class="end-picker"><input type="hidden" name="days" value="${days}"><input type="hidden" name="metric" value="${metric}">
      <label>Through <input type="date" name="end" value="${through}" min="${coverage.minDate}" max="${coverage.today}"></label>
      <button type="submit">Go</button>
    </form>
  </div>
  <div class="overview">
    <nav aria-label="Traffic">${trafficCard}</nav>
    <nav class="activity" aria-label="Bar activity">${cards(metrics.slice(1, 4))}</nav>
  </div>
  <section class="trend" id="trend" aria-labelledby="daily-trends">
    <h2 id="daily-trends">${labels[metric]} trend</h2>
    <p class="comparison">${through < coverage.earliest ? "No recorded history in this period" : number.format(sum(currentDates, metric)) + " this period"} · ${previousDates[0] < coverage.earliest ? "Previous period has incomplete history" : number.format(sum(previousDates, metric)) + " in the previous " + days + " days"}${chartSize > 1 ? " · Weekly totals" : ""}</p>
    <div class="key">
      <span>${short(from)}–${short(through)}</span>
      <span class="prior">${short(previousDates[0])}–${short(previousDates.at(-1))}</span>
    </div>
    <style>${readoutRules}</style>
    <div class="chart" style="--days:${groups}">
      <div class="chart-readout">${readouts}</div>
      <div class="scale" aria-hidden="true">${ticks}</div>
      <div class="plot">
        <div class="gridlines" aria-hidden="true"><span></span><span></span><span></span></div>
        ${series(currentTrend, "")}${series(previousTrend, "previous")}
        <div class="picker" role="radiogroup" aria-label="Inspect daily counts">${selectors}</div>
      </div>
      <div class="chart-dates" aria-hidden="true"><span>${short(from)}</span><span>${short(through)}</span></div>
    </div>
    <details class="daily">
      <summary>Daily counts</summary>
      <table aria-label="Daily counts for ${labels[metric]}, UTC">
        <thead><tr><th scope="col">Date</th><th scope="col">Count</th><th scope="col">Prior date</th><th scope="col">Prior count</th></tr></thead>
        <tbody>${entries}</tbody>
      </table>
    </details>
    <p class="note">${through === coverage.today ? "Today’s count is still in progress. " : ""}${metric === "visit" ? "Page loads include repeat visits. " : ""}${dates[0] < coverage.earliest ? "A dash means history is unavailable." : ""}</p>
  </section>
  <details class="more acquisition">
    <summary>Traffic sources</summary>
    <p class="note">Recorded arrivals by source and first page. Page loads within the site are excluded.</p>
    ${sourcesMarkup}
  </details>
  <details class="more"${metrics.findIndex(([event]) => event === metric) >= 4 ? " open" : ""}>
    <summary>More metrics</summary>
    <nav class="totals" aria-label="More metrics">${cards(metrics.slice(4))}</nav>
  </details>
  <details class="metric-guide">
    <summary aria-label="What these numbers mean"><span class="info-icon" aria-hidden="true">i</span></summary>
    <div class="guide-content">
      <h2>What these numbers mean</h2>
      <p>Insights counts recorded actions. The totals do not identify individual people, bottles, or cocktails.</p>
      <dl>${guideEntries}</dl>
    </div>
  </details>`;
}
