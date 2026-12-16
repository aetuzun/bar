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
  const reply=(body,status=200)=>new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1"><title>Insights · The Home Bar</title>
  <style>
    *{box-sizing:border-box}body{margin:0;background:#f8f8f4;color:#20221d;font:16px/1.5 system-ui,sans-serif}
    main{max-width:960px;margin:auto;padding:24px 20px 52px}header{border-bottom:1px solid #cacdc3;padding-bottom:12px;font-weight:700}
    h1{font-size:clamp(3rem,9vw,5.5rem);letter-spacing:-.08em;line-height:1;margin:30px 0 16px}
    h2{letter-spacing:-.04em;margin-top:30px}p{color:#4f554b}
    nav{display:flex;gap:8px}a{color:inherit}nav a{border:1px solid #aab0a3;border-radius:999px;padding:7px 14px;text-decoration:none;background:white}
    nav a[aria-current]{background:#254c3b;color:white;border-color:#254c3b}a:focus-visible,summary:focus-visible{outline:2px solid #245341;outline-offset:4px}
    .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr));gap:10px}
    .card,details{background:#fff;border:1px solid #d7dbd2;border-radius:14px;padding:14px}
    .card strong{display:block;font-size:2.1rem;letter-spacing:-.05em}details{margin:10px 0}summary{cursor:pointer;font-weight:650}
    .bars{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);align-items:end;gap:3px;height:88px;margin:14px 0}
    .bars span{height:var(--height);min-height:2px;background:#47755e;border-radius:3px 3px 0 0}
    table{border-collapse:collapse;width:100%;text-align:left}caption{text-align:left;color:#4f554b}td,th{padding:5px 8px;border-bottom:1px solid #eceee7}td:last-child{text-align:right}
  </style></head><body><main><header>The Home · Bar</header><h1>Insights</h1>${body}</main></body></html>`,{status,headers});

  if (url.origin !== "https://thehome.bar") {
    return reply("<p>Open Insights at thehome.bar.</p>",403);
  }

  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team ?? "") || !/^[a-f0-9]{64}$/i.test(aud ?? "")) {
    return reply("<p>Insights sign-in settings are incomplete.</p>",503);
  }

  const assertion = request.headers.get("Cf-Access-Jwt-Assertion")?.trim();
  const accessCookie = request.headers.get("Cookie")?.split(";")
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith("CF_Authorization="));
  const accessToken = assertion || accessCookie?.slice("CF_Authorization=".length);
  if (!(await authorize(accessToken,team,aud))) {
    return reply(accessToken
      ? "<p>Insights could not verify your Cloudflare Access session.</p>"
      : "<p>Cloudflare Access sign-in is required.</p>",403);
  }

  if (!/^[a-f0-9]{32}$/i.test(account ?? "") || !token) {
    return reply("<p>Insights is signed in, but its analytics settings are incomplete.</p>",503);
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
    if(!result.ok) return reply("<p>Counts are unavailable. Check the analytics token and try again.</p>",502);
    const {data}=await result.json();
    if(!Array.isArray(data)) throw new Error("Missing count data");
    return reply(report(data,days));
  } catch {
    return reply("<p>Counts are temporarily unavailable. Refresh to try again.</p>",502);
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
  const ranges=[7,30].map(range=>`<a href="/insights?days=${range}"${days===range?' aria-current="page"':''}>${range} days</a>`).join("");
  const cards=Object.keys(labels).slice(0,4).map(event=>`<div class="card">${labels[event]}<strong>${sum(event)}</strong></div>`).join("");
  const trends=Object.entries(labels).map(([event,label])=>{
    const values=totals(event);
    const max=Math.max(1,...values);
    const bars=values.map(value=>`<span style="--height:${Math.round(100*value/max)}%"></span>`).join("");
    const entries=dates.map((day,i)=>`<tr><th scope="row">${day}</th><td>${number.format(values[i])}</td></tr>`).join("");
    return `<details><summary>${label} · ${sum(event)}</summary><div class="bars" aria-hidden="true">${bars}</div>
      <table><caption>Daily totals in UTC</caption><thead><tr><th scope="col">Day</th><th scope="col">Count</th></tr></thead><tbody>${entries}</tbody></table></details>`;
  }).join("");
  return `<nav aria-label="Date range">${ranges}</nav><p>${dates[0]} to ${dates.at(-1)} (UTC). Page loads include repeat visits.</p>
    <div class="cards">${cards}</div><h2>Daily trends</h2>${trends}`;
}
