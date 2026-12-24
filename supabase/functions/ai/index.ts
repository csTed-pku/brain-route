// 脑力路线 · AI 中转：网页只调这里，火山引擎的 key 只存在 Supabase 后台的 ARK_API_KEY 里。
// POST {op:'chat', tier:'fast'|'pro', messages:[...], max_tokens?, temperature?} → {text}
// POST {op:'news'} → {items:[{title, src}]}
const ARK = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
const MODEL: Record<string, string> = {
  fast: 'deepseek-v4-flash-ga-260731',
  pro: 'deepseek-v4-pro-ga-260813',
};
const FEEDS = [
  ['https://www.chinanews.com.cn/rss/scroll-news.xml', '中新网'],
  ['https://feeds.bbci.co.uk/zhongwen/simp/rss.xml', 'BBC 中文'],
];
const ALLOW = ['https://csted-pku.github.io', 'http://localhost:8765', 'http://127.0.0.1:8765'];

function cors(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin && ALLOW.includes(origin) ? origin : ALLOW[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json; charset=utf-8',
  };
}

async function news() {
  const items: { title: string; src: string }[] = [];
  await Promise.all(FEEDS.map(async ([url, src]) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const x = await r.text();
      const ts = [...x.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/g)]
        .map(m => m[1].trim()).filter(t => t.length > 6).slice(0, 25);
      ts.forEach(title => items.push({ title, src }));
    } catch (_) { /* 某个源失败就跳过 */ }
  }));
  return items;
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  try {
    const b = await req.json();
    if (b.op === 'news') return new Response(JSON.stringify({ items: await news() }), { headers: h });
    const key = Deno.env.get('ARK_API_KEY');
    if (!key) return new Response(JSON.stringify({ error: 'no_key' }), { status: 500, headers: h });
    const r = await fetch(ARK, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL[b.tier] || MODEL.fast,
        messages: b.messages,
        max_tokens: Math.min(b.max_tokens || 1200, 4000),
        temperature: b.temperature ?? 0.7,
        thinking: { type: 'disabled' }, // 关掉深度思考：出题和点评从 30 秒降到 5 秒左右
      }),
    });
    const d = await r.json();
    if (!r.ok) return new Response(JSON.stringify({ error: d?.error?.code || 'ark_' + r.status }), { status: 502, headers: h });
    return new Response(JSON.stringify({ text: d.choices?.[0]?.message?.content || '' }), { headers: h });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e).slice(0, 200) }), { status: 500, headers: h });
  }
});
