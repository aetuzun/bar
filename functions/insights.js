export async function onRequestGet({request,env}) {
  const url = new URL(request.url);
  const team = env.BAR_ACCESS_TEAM?.trim().replace(/\/$/, "");
  const aud = env.BAR_ACCESS_AUD?.trim();
  const account = env.BAR_CF_ACCOUNT?.trim();
  const token = env.BAR_ANALYTICS_READ_TOKEN?.trim();
  const headers={
    "Content-Type":"text/html; charset=utf-8", "Cache-Control":"private, no-store",
    "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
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
      --ink: #111;
      --muted: #5e5b55;
      --line: #c6c4bc;
      --card: #f6f5f3;
      font: 100%/1.4 "Helvetica Neue", Helvetica, Arial, sans-serif;
      color: var(--ink);
      background: #fff;
    }
    * { box-sizing: border-box; }
    body, h1, h2, p, dl, dd { margin: 0; }
    main { width: min(1040px, 91%); margin-inline: auto; padding-bottom: 44px; }
    header {
      display: flex;
      align-items: center;
      min-height: 60px;
      border-bottom: 1px solid var(--ink);
    }
    header a { font-size: 1.35rem; font-weight: 700; letter-spacing: -.065em; text-decoration: none; }
    a { color: inherit; }
    a:focus-visible, summary:focus-visible { outline: 2px solid #4f54a1; outline-offset: 3px; }
    .pagehead { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 20px; padding-block: 18px 8px; }
    h1 { font-size: clamp(2rem, 4.8vw, 2.85rem); line-height: 1.05; letter-spacing: -.067em; }
    h2 { font-size: 1.25rem; letter-spacing: -.035em; }
    nav { display: flex; gap: 18px; }
    nav a { display: inline-flex; align-items: center; min-height: 44px; text-decoration: none; white-space: nowrap; font-size: .9rem; }
    nav a[aria-current] { font-weight: 700; text-decoration: underline; text-underline-offset: .45em; text-decoration-thickness: 2px; }
    .period, .message, .chart-dates, caption { color: var(--muted); }
    .period, .note { font-size: .82rem; }
    .message { margin-top: 8px; }
    .totals { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); background: var(--card); margin-block: 14px 18px; }
    .totals > div { min-width: 0; padding: 8px 14px; border-inline-end: 1px solid #dedbd4; }
    .totals > div:last-child { border-inline-end: 0; }
    .totals dt { font-size: .81rem; color: var(--muted); }
    .totals dd { margin-top: 1px; font-size: 1.5rem; font-weight: 700; line-height: 1.15; font-variant-numeric: tabular-nums; }
    .trends { margin-top: 5px; border-top: 1px solid var(--ink); }
    .trend { border-bottom: 1px solid var(--line); }
    summary { cursor: pointer; min-height: 44px; padding-block: 11px; }
    .trend > summary { position: relative; padding-inline-end: 64px; font-size: .95rem; font-weight: 650; }
    .trend-total { position: absolute; inset-inline-end: 4px; font-variant-numeric: tabular-nums; }
    .plot { background: var(--card); padding: 8px 12px 5px; }
    .bars { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); align-items: end; gap: min(.65vw, 6px); border-bottom: 1px solid var(--line); height: 85px; }
    .bars span { height: var(--height); background: var(--ink); }
    .chart-dates { display: flex; justify-content: space-between; font-size: .72rem; margin-top: 3px; }
    .empty { min-height: 55px; display: grid; place-items: center; color: var(--muted); font-size: .85rem; }
    .daily > summary { color: var(--muted); font-size: .82rem; }
    table { border-collapse: collapse; width: 100%; font-size: .86rem; }
    caption { text-align: left; padding-block: 2px 6px; }
    th, td { padding: 5px 8px; text-align: left; border-top: 1px solid #dedbd4; }
    td:last-child, th:last-child { text-align: right; font-variant-numeric: tabular-nums; }
    .note { margin-top: 12px; color: var(--muted); }
    @media (max-width: 540px) {
      header { min-height: 48px; }
      header a { font-size: 1.18rem; }
      .pagehead { padding-block: 12px 3px; }
      nav { gap: 12px; }
      nav a { font-size: .81rem; }
      .totals { margin-block: 10px 14px; }
      .totals > div { padding-inline: 7px; }
      .totals dt { font-size: .69rem; }
      .totals dd { font-size: 1.25rem; }
      .bars { height: 67px; }
    }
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

  const days=url.searchParams.get("days")==="30"?30:7;
  try {
    const query=`SELECT toDate(timestamp) AS day, blob1 AS event, SUM(_sample_interval * double1) AS total
      FROM home_bar_events WHERE timestamp >= toStartOfDay(NOW()) - INTERVAL '${days-1}' DAY
      GROUP BY day, event ORDER BY day FORMAT JSON`;
    const result=await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/analytics_engine/sql`,{
      method:"POST",redirect:"manual",signal:AbortSignal.timeout(8000),
      headers:{Authorization:`Bearer ${token}`,"Content-Type":"text/plain"},body:query,
    });
    if(!result.ok) return message("Counts are unavailable. Check the analytics token and try again.",502);
    const {data}=await result.json();
    if(!Array.isArray(data)) throw new Error("Missing count data");
    return reply(report(data,days));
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

function report(rows,days) {
  const labels={visit:"Page loads",bottle_added:"Bottles added",cocktail_saved:"Cocktails saved",
    menu_published:"Menus published",guest_menu_opened:"Guest menus opened",custom_cocktail_created:"Custom cocktails created",
    menu_saved:"Named menus saved",backup_restored:"Backups restored"};
  const today=new Date();
  const dates=Array.from({length:days},(_,i)=>new Date(Date.UTC(today.getUTCFullYear(),
    today.getUTCMonth(),today.getUTCDate()-days+1+i)).toISOString().slice(0,10));
  const counts=new Map();
  for(const {day,event,total} of rows) {
    const amount=Number(total);
    if(dates.includes(day)&&Object.hasOwn(labels,event)&&Number.isFinite(amount)&&amount>=0) counts.set(day+event,amount);
  }
  const totals=event=>dates.map(day=>counts.get(day+event)??0);
  const number=new Intl.NumberFormat("en",{maximumFractionDigits:0});
  const sum=event=>number.format(totals(event).reduce((a,b)=>a+b,0));
  const ranges = [7, 30].map(range => `<a href="/insights?days=${range}"${days === range ? ' aria-current="page"' : ""}>${range} days</a>`).join("");
  const summary = Object.entries(labels).slice(0, 4).map(([event, label]) =>
    `<div><dt>${label}</dt><dd>${sum(event)}</dd></div>`).join("");
  const shortDate = new Intl.DateTimeFormat("en", {month:"short", day:"numeric", timeZone:"UTC"});
  const dateLabel = day => shortDate.format(new Date(day));
  const trends = Object.entries(labels).map(([event, label]) => {
    const values = totals(event);
    const max = Math.max(...values);
    const bars = max ? values.map(value => `<span style="--height:${100 * value / max}%"></span>`).join("") : "";
    const plot = bars
      ? `<div class="plot" aria-hidden="true">
          <div class="bars">${bars}</div>
          <div class="chart-dates"><span>${dateLabel(dates[0])}</span><span>${dateLabel(dates.at(-1))}</span></div>
        </div>`
      : '<p class="empty plot">No events in this period.</p>';
    const entries = dates.map((day, i) =>
      `<tr><th scope="row">${day}</th><td>${number.format(values[i])}</td></tr>`).join("");
    return `<details class="trend"${event === "visit" ? " open" : ""}>
      <summary>${label}<span class="trend-total">${sum(event)}</span></summary>
      ${plot}
      <details class="daily">
        <summary>Daily counts</summary>
        <table>
          <caption>${label} by day (UTC)</caption>
          <thead><tr><th scope="col">Date</th><th scope="col">Count</th></tr></thead>
          <tbody>${entries}</tbody>
        </table>
      </details>
    </details>`;
  }).join("");
  return `<div class="pagehead">
    <h1>Insights</h1>
    <nav aria-label="Date range">${ranges}</nav>
  </div>
  <p class="period">${dates[0]} to ${dates.at(-1)} (UTC)</p>
  <dl class="totals" aria-label="Totals for the selected period">${summary}</dl>
  <section aria-labelledby="daily-trends">
    <h2 id="daily-trends">Daily trends</h2>
    <div class="trends">${trends}</div>
    <p class="note">Page loads include repeat visits.</p>
  </section>`;
}
