/* Petty Theft Auto · 偏门通讯 / MOD-05
 * The simulation uses the city's clock alone. No networking, device camera,
 * microphone, account, payment or real-market data. Only the wallet is saved.
 */
(function (host, factory) {
  "use strict";
  const phone = factory(typeof module==="object"&&module.exports?require("./city-shuttle-longlight-mart"):host.CityShuttleLonglightMart);
  if (typeof module === "object" && module.exports) module.exports = phone;
  else host.CityShuttlePhone = phone;
})(typeof globalThis === "object" ? globalThis : this, function (Mart) {
  "use strict";
  const SAVE_KEY = "city-shuttle:sideband-wallet:v1";
  const SOUP_SHOP = {name:"榕桥 · 合興粉麵",x:-1324.1365,y:.3775,z:2306.68};
  const SOUP_SEALS = {plain:"原盖",paper:"纸封",ring:"夹环"};
  const RECORD_TIME = 4;
  const FRAME_COUNT = 16;
  const CAP = 999999999;
  const finite = Number.isFinite;
  const bound = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const whole = (v, fallback = 0, max = CAP) => Number.isSafeInteger(v) && v >= 0 && v <= max ? v : fallback;
  const text = (v, n = 80) => typeof v === "string" ? v.trim().slice(0, n) : "";
  const number = n => Math.round(n).toLocaleString("zh-CN");
  const signed = n => (n > 0 ? "+" : "") + number(n);
  const money = n => number(n) + " 钞";
  const distance = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
  const metres = m => !finite(m) ? "定位中" : m >= 1000 ? (m / 1000).toFixed(1) + " km" : Math.ceil(m) + " m";
  function point(p) {
    if (!p || !finite(p.x) || !finite(p.z) || Math.abs(p.x) > 100000 || Math.abs(p.z) > 100000) return null;
    return {x: p.x, z: p.z, ...(finite(p.y) ? {y: p.y} : {})};
  }
  function tag(value) {
    let v = 2166136261;
    for (let i = 0; i < value.length; i++) v = Math.imul(v ^ value.charCodeAt(i), 16777619);
    return v >>> 0;
  }
  function prepend(list, entry, limit) {
    list.unshift(entry);
    if (list.length > limit) list.length = limit;
  }
  const ASSETS = [
    {id: "six", name: "67币", base: 67, motto: "发行上限？印刷店六点关门。"},
    {id: "brick", name: "砖头币", base: 38, motto: "一币一砖。仓库在顶楼，没电梯。"},
    {id: "oil", name: "710虫油股", base: 105, motto: "实物交割请自己带瓶。"},
    {id: "air", name: "空气咖啡股", base: 54, motto: "本季新品：少冰、无糖、去杯。"}
  ];
  // Paper prices respond to *fictional* street events, never to outside data.
  const MOVES = {
    duck: [18, -7, 0, 8], cone: [-5, 14, 0, -16], dance: [23, 0, 0, 13], flock: [6, -4, 12, -19], blackout: [8, -17, 9, -34],
    gravity: [24, -38, 0, -12], wanted: [9, -5, 0, -12], fan: [23, 0, 0, 26],
    fans: [23, 0, 0, 26], fire: [4, 18, 0, -21], zoo: [16, 0, -6, 7],
    tornado: [11, 28, 0, -18], volcano: [5, 17, 9, -9], tsunami: [-12, 31, 0, -17],
    lightning: [-9, 14, 3, -12], meteor: [34, -22, 0, 0], swarm: [4, 0, 46, -14],
    weather: [4, 6, -6, 12], delivery: [0, 0, 0, 5], dispatch: [5, 0, 0, 0],
    ride: [2, 0, 3, 0], clip: [4, 0, 0, 0], mission: [6, 4, 0, 3]
  };
  const COMMENTS = {
    duck: ["水务局说了，黄的按浮标算。", "等回家发现浴缸里停着一艘船。"],
    flock: ["那只叼走我发票的，给个抬头。", "鸽子群里谁在拼我的早餐？"],
    gravity: ["顶楼邻居敲门问我，天花板算谁家的。", "鞋底还在一楼，人已经到了。"],
    blackout: ["刚喊完五杀，全城一起转圈。", "我家路由器重启了三遍，最后发现是街区的问题。"],
    cone: ["中间那只锥桶怎么还自己往前挪？", "店门都让开了，镜头就是不肯横过来。"],
    dance: ["我妈在最前排。她说音箱是自己跟过来的。", "这段听熟了，摊主开始按节奏切葱。"],
    wanted: ["后排的让一下，我钥匙掉地上了。", "路口卖凳子的大爷先赚了一笔。"],
    fans: ["别挤了！我跟他合照只拍到了我自己。", "求原图。顺便问下我那只鞋还在吗？"],
    zoo: ["园方：年卡仅限本人，不含陪跑。", "刚在门口排队买票，主角先出来了。"],
    fire: ["别点外卖了，锅都上新闻了。", "烧糊的味儿都到我家窗台了。"],
    swarm: ["我才关了半扇窗，已经凑够一桌了。", "收虫油的，来趟我家纱窗。"],
    weather: ["阳台晾的衣服还认识回来的路吗？", "我妈今天第三次把被子拿进来了。"],
    tornado: ["谁家晾衣杆带着衣服超我车了？", "顺风件真的顺风了。"],
    ride: ["师傅，我好像看见刚才那个路口了。", "表走得挺快，人呢？"],
    delivery: ["这汤还能喝。给你个五星，勺子呢？", "您已到达目的地，顾客搬家了。"],
    clip: ["你再回头看看，刚才那人是不是也在拍你？", "前排。谁来告诉我这条街叫什么？"],
    mission: ["我这边有把伞，过来拿。", "什么时候轮到我那张报修单？"],
    city: ["左下角那位，菜掉了。", "就说今天这班车怎么还没到。"]
  };
  const CHANNELS = [
    {freq: "99.6", name: "绝望新闻台", lines: [
      "本台晚一分钟报新闻。好处是大部分谣言已经自己辟完了。",
      "寻物启事：一把折叠伞，展开后不认识失主。拾到请勿试开。",
      "交通快讯：市区所有捷径，现在都比大路多两个红灯。",
      "早市摊主请注意，六号秤今天称的是心情，暂不结算。"
    ]},
    {freq: "104.2", name: "阴谋论深夜电台", lines: [
      "外星人为什么怕四十二？听众老周说，试了四十一次以后，他们把他拉黑了。",
      "电梯里没有四十二楼。开发商说这楼只有八层。我看事情没这么简单。",
      "你见过收费站换班，见过月亮换班吗？电话那头不要笑。",
      "刚刚有听众向本台提供了确凿证据。很遗憾，文件需要解压密码。"
    ]},
    {freq: "88.8", name: "街头吵架调解频道", lines: [
      "甲：他天天在我窗下练唢呐！乙：我吹的是空调外机。主持：先把电闸推上去试试。",
      "邻居说鞋柜越界三厘米。调解员量完才发现，整条楼道歪了。",
      "老冯坚持这是他的停车位。老冯太太提醒他，车已经卖了半年。",
      "双方都认为对方应当先道歉。我们请来了刚才那只先动嘴的鹅。"
    ]},
    {freq: "107.7", name: "赛博蹦迪电音", lines: [
      "偏门制作组 / 末班车不等鼓点", "偏门制作组 / 空调水落在铁棚上",
      "偏门制作组 / 收摊之后", "偏门制作组 / 四十二层的灯"
    ]}
  ];
  const MENUS = ["麻辣烫，汤面离碗沿一指", "冰豆花，不要变成常温", "份量可疑的双皮奶", "刚出锅的四碗鱼蛋", "巨无霸一口酥", "葱花另装的艇仔粥", "五杯七分满的奶茶", "只买汤的牛肉面"];
  const RIDE_LINES = ["老板睡着了，绕街开一圈", "给迷路的导航校里程", "计价表年检差最后一程", "宠物店包车送一箱空气"];
  const DISASTERS = ["meteor", "volcano", "lightning", "swarm", "tornado", "tsunami"];
  const isShort = hold => hold.side === "short";
  const proceeds = a => !a.qty ? 0 : isShort(a) ? Math.max(0, 2 * a.basis - a.price * a.qty) : a.price * a.qty;
  const success = message => ({ok: true, message});
  const failure = message => ({ok: false, message});

  function create(options = {}) {
    let saved = options.saved || {};
    if (saved.version !== 1) saved = {};
    let cash = whole(saved.cash, 670), fans = whole(saved.fans), sent = whole(saved.sent), done = whole(saved.done);
    let soupStamp = typeof saved.soupStamp==="string" && Object.hasOwn(SOUP_SEALS,saved.soupStamp) ? saved.soupStamp : "";
    let soupCode = saved.soupCode==="36" ? "36" : "63";
    let tick = whole(saved.tick), seed = whole(saved.seed, 71067, 4294967295);
    const assets = ASSETS.map(def => {
      const s = saved.quotes?.[def.id];
      const price = whole(s?.price, def.base, def.base * 5) || def.base;
      const qty = whole(s?.qty, 0, 500);
      const basis = whole(s?.basis, 0, def.base * 5 * qty);
      const held = qty > 0 && basis >= qty && ["long", "short"].includes(s?.side);
      return {...def, price, qty: held ? qty : 0, side: held ? s.side : "",
        basis: held ? basis : 0, history: [price], note: "开市参考价", delta: 0};
    });
    const ledger = [], posts = [], pending = [], bulletin = [], jobsites = [];
    const seen = new Set(), prev = new Map(), starts = options.starts || [];
    for (const p of starts) if (point(p) && text(p.name)) jobsites.push({...point(p), name: text(p.name, 42)});
    let now = 0, previous = null, nextTick = 8, latest = {}, player = null, district = "本城", vehicle = null;
    let job = null, orderNo = 0, offerSet = [], serial = 0, recording = null, draft = null;
    let recentScene = null, lastPlace = null, station = -1, tuned = 0, stationNews = null, destination = null;
    let active = null, lastSeenWeather = "", lastCrowd = null;
    let lastWorldEvent = -500, lastScan = -500, lastVehicle = null;
    const note = (message, life) => options.notify?.(message, life);
    const nextId = key => key + "-" + (++serial);
    const elapsed = at => Math.max(0, Math.round(now - at));
    function save() {
      return {version: 1, cash, fans, sent, done, tick, seed, ...(soupStamp ? {soupStamp,soupCode} : {}),
        quotes: Object.fromEntries(assets.map(({id, price, qty, basis, side}) => [id, {price, qty, basis, side}]))};
    }
    function persist() { options.save?.(save()); }
    function book(label, change) {
      const revised = bound(cash + change, 0, CAP);
      prepend(ledger, {label, change: revised - cash}, 15);
      cash = revised;
    }
    function markers() {
      if (!job?.target) return [];
      return [{id: job.id, ...point(job.target), name: job.target.name, kind: "job",
        radius: job.radius, detail: job.title, expiresAt: previous + Math.max(0, job.until - now)}];
    }
    function navigate(p) {
      if (!point(p)) return failure("这条消息没有可以定位的街口。");
      if (destination && destination !== p.id) options.clearWaypoint?.(destination);
      destination = p.id;
      options.setWaypoint?.({id: p.id, name: text(p.name, 48), ...point(p)});
      return success("已标记：" + p.name);
    }
    function locate(id) {
      if (id === "active" && active) return navigate({...active.target || active, id: "phone-active-" + active.id, name: active.title});
      if (id === "job" && job?.target) return navigate({...job.target, id: job.id});
      const post = posts.find(p => p.id === id);
      return post?.spot ? navigate({...post.spot, name: post.title, id: "phone-post-" + id}) : failure("定位已失效。");
    }
    function setPrice(a, next, reason) {
      const old = a.price;
      a.price = bound(Math.round(next), 1, 5 * a.base);
      a.delta = a.price - old;
      if (a.delta) a.note = reason;
      a.history.push(a.price);
      if (a.history.length > 25) a.history.shift();
      if (isShort(a) && proceeds(a) === 0) {
        book(a.name + " · 押金用尽", 0);
        a.side = ""; a.qty = a.basis = 0;
        note(a.name + "反向单押金用尽，已自动结算。");
      }
    }
    function marketTick() {
      tick++;
      for (const a of assets) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const noise = (seed % 9) - 4;
        setPrice(a, a.price + noise + (a.base - a.price) * .08, "整点小票竞价");
      }
    }
    function shock(kind, title, phase) {
      const effects = Object.hasOwn(MOVES, kind) ? MOVES[kind] : [6, -4, 3, -8];
      const sign = ["resolve", "timeout", "cancel", "caught", "help", "resolved", "fixed", "complete", "end", "calm", "leave"].includes(phase) ? -.55 : phase === "chaos" ? 1.4 : 1;
      const moves = [];
      for (const [i, value] of effects.entries()) {
        if (!value) continue;
        const a = assets[i];
        setPrice(a, a.price * (1 + sign * value / 100), title);
        if (a.delta) moves.push({id: a.id, name: a.name, delta: a.delta});
      }
      return moves.sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta));
    }
    function trade(id, side, count = 1) {
      const a = assets.find(item => item.id === id);
      if (!a) return failure("找不到这张小票。");
      if (side === "close") {
        if (!a.qty) return failure("没有持单。");
        const paid = proceeds(a), diff = paid - a.basis;
        book(a.name + " · " + (isShort(a) ? "平反向单" : "卖出") + " " + a.qty + " 份", paid);
        a.qty = a.basis = 0; a.side = ""; persist();
        return success("收回 " + money(paid) + "，本单 " + signed(diff) + " 钞。");
      }
      if ((side !== "long" && side !== "short") || ![1, 5, 10].includes(count)) return failure("这笔委托没看懂。");
      if (a.side && a.side !== side) return failure("先结清手上这单。");
      if (a.qty + count > 500) return failure("小票夹满了，最多 500 份。");
      const cost = a.price * count;
      if (cash < cost) return failure("钱包还差 " + money(cost - cash) + "。去拼命送接一单？");
      book(a.name + (side === "short" ? " · 反向押金 " : " · 买入 ") + count + " 份", -cost);
      a.qty += count; a.basis += cost; a.side = side; persist();
      return success((isShort(a) ? "押金已留存" : "买入成功") + " · " + count + " 份，共 " + money(cost));
    }
    const martReceipts=new Map();let latestMartId=0;
    function buyMart(request){
      const id=request?.id, sku=request?.sku;
      const yes=out=>({id,sku,...out});
      if(!Number.isSafeInteger(id)||id<1||typeof sku!=="string"||!Mart?.SHOP||!Object.hasOwn(Mart.SHOP,sku))return yes({ok:false,reason:"sku"});
      const previous=martReceipts.get(id);
      if(previous)return previous.sku===sku?{...previous}:yes({ok:false,reason:"stale"});
      if(id<=latestMartId)return yes({ok:false,reason:"stale"});
      latestMartId=id;
      const item=Mart.SHOP[sku], result=yes(cash>=item.price?{ok:true}:{ok:false,reason:"funds"});
      if(result.ok){
        book("长明便利 · 买了"+item.label,-item.price);
        persist();
      }
      martReceipts.set(id,result);
      if(martReceipts.size>256)martReceipts.delete(martReceipts.keys().next().value);
      return {...result};
    }
    function report(event) {
      if (!event || !text(event.title, 52)) return null;
      const id = event.id != null ? String(event.id).slice(0, 110) : nextId("outside");
      if (seen.has(id)) return null;
      seen.add(id);
      if (seen.size > 192) seen.delete(seen.values().next().value);
      const kind = text(event.kind, 32) || "city", title = text(event.title, 52);
      const body = text(event.text || event.body, 119);
      const spot = point(event);
      const at = now, key = nextId("post"), local = distance(spot, player) <= 110;
      const opinions = Object.hasOwn(COMMENTS, kind) ? COMMENTS[kind] : COMMENTS.city;
      const post = {kind, id: key, title, body, spot, at, local,
        author: text(event.author, 28) || (local ? "街口蹲点组" : "偏门新闻社"),
        views: 260 + tag(id + title) % 4200, comment: opinions[tag(id + title) % opinions.length],
        moves: event.noShock ? [] : shock(kind, title, event.phase), clip: event.clip || null};
      prepend(posts, post, 28);
      if (kind !== "city" && kind !== "weather" && local && !event.personal) recentScene = post;
      if (!event.silent) {
        pending.push({due: now + 60, title, body, personal: !!event.personal || local});
        if (pending.length > 72) pending.shift();
      }
      if (!event.personal && !event.noCapture && local && now - lastWorldEvent >= 6) {
        lastWorldEvent = now;
        options.autoRecord?.(key);
      }
      if (post.moves.length) persist();
      return post;
    }
    function news(event) { return report({...event, id: nextId("news")}); }
    function react(frame) {
      const current = frame.sandbox?.active;
      const activeId = current && point(current) ? String(current.id) : null;
      if (active?.id && activeId !== active.id && destination === "phone-active-" + active.id) {
        options.clearWaypoint?.(destination); destination = null;
      }
      active = activeId ? {id: activeId, kind: text(current.kind), title: text(current.title) || "街头现场",
        seconds: finite(current.seconds) ? Math.max(0, current.seconds) : 90, target: point(current.target), ...point(current)} : null;
      for (const e of frame.sandbox?.events || []) {
        if (e && e.id != null) report({...e, id: "sandbox:" + e.id,
          personal: e.kind === "wanted" || ["chaos", "resolve", "caught", "help", "mischief", "hunt", "leave"].includes(e.phase)});
      }
      if (now - lastScan < .4) return;
      lastScan = now;
      const weather = frame.weather;
      if (weather) {
        const condition = (weather.hail > .08 && "冰雹") || (weather.snow > .2 && "大雪") ||
          (weather.rain > .45 && "暴雨") || (weather.aurora > .2 && "极光") || (weather.heat > .6 && "热浪") || "";
        if (condition && condition !== lastSeenWeather) news({kind: "weather", title: district + "见到" + condition,
          body: "气象站电话占线。街坊们已经把阳台当成了观测站。", ...player});
        lastSeenWeather = condition;
      }
      const ride = frame.vehicle;
      if (ride?.kind && ride.kind !== lastVehicle && player && now > 1) news({kind: "ride",
        title: district + "多了一位" + (text(ride.label, 15) || "乘客"), body: text(ride.detail) || "一上车，终于不用靠腿了。",
        ...player, personal: true, noShock: true});
      lastVehicle = ride?.kind;
      for (const kind of DISASTERS) {
        const a = frame[kind];
        if (a && !prev.get(kind)) {
          const focus = a.target || a.routes?.[0]?.target;
          news({kind, title: text(a.label) || text(focus?.name) || "气象站发出现场通报",
            body: text(a.note || a.guidance || focus?.name) || "地图上标出了值守点。", ...point(focus)});
        }
        prev.set(kind, !!a);
      }
      for (const e of frame.events || []) {
        const zoo = e.id === "qing-cape-rolling-enrichment";
        const fire = e.id === "port-kitchen-01" || e.kind === "fire" || e.type === "fire";
        if (!zoo && !fire) continue;
        const before = prev.get(e.id);
        prev.set(e.id, e.phase);
        if (e.phase === before || !e.phase || e.phase === "idle") continue;
        if (fire && e.phase === "alarm") news({kind: "fire", ...point(e), title: "东港厨房的锅盖响了三条街",
          body: "店门口排队的食客已撤到路边。今天的招牌菜要晚一点。"});
        if (zoo && (!before || before === "idle")) news({kind: "zoo", ...point(e),
          title: "动物园的玩具比游客先开始逛街", body: text(e.label) || "饲养员正在招手，路人纷纷举起手机。"});
      }
    }
    // Orders are anchored to the same tested ground points as world spawning.
    // A dispatch contract requires a new, valid film, not a menu button at the POI.
    function offers() {
      if (!player || job) return [];
      const pool = jobsites.map(p => ({...p, d: distance(p, player)}))
        .filter(p => p.d > 17).sort((a,b) => a.d - b.d);
      const cycle = Math.floor(now / 75) + done + orderNo;
      const card = (kind, title, task, reward, seconds, target, radius = 10, extra = {}) =>
        ({id: "order-" + kind + "-" + cycle, kind, title, task, reward, seconds, target, radius, ...extra});
      const result = [];
      if (pool.length) {
        const which = cycle % Math.min(3, pool.length);
        const place = pool[which].d < pool[0].d * 2.8 + 80 ? pool[which] : pool[0];
        const amount = Math.round(49 + Math.sqrt(place.d) * 6);
        result.push(card("delivery", MENUS[cycle % MENUS.length],
          "到店 10 米内慢下或停步。跑太快、突然刹停会洒汤扣小费。", amount, 60 + Math.ceil(place.d / 2.7), place));
      }
      const scene = active && active.seconds >= 12 && distance(active, player) < active.seconds * 8 + 25 ? active : null;
      const spot = scene ? {...point(scene), name: scene.title} : {...player, name: district + " · 接单街口"};
      result.push(card("dispatch", scene ? "独家：" + scene.title : "街拍征集：" + district,
        "留在标记 35 米内，一镜到底拍 4 秒，再到抖抽象发布。", scene ? 176 : 61,
        scene ? Math.ceil(scene.seconds) + 25 : 90, spot, 35));
      const goal = [120, 180, 240, 150][cycle % 4];
      result.push(card("ride", RIDE_LINES[cycle % RIDE_LINES.length],
        "驾驶地面载具累计 " + goal + " 米。步行、乘客席和传送不计。", 66 + Math.round(goal * .4), 220,
        null, 0, {goal}));
      // Available from the original 棉织巷 start or the neighbourhood itself.
      // Keep the rotating express, press and cab cards at their old positions.
      const d = distance(player,SOUP_SHOP);
      if (d < 390) result.push(card("soup", "雨不进碗",
        (soupStamp ? "阿鹭把上回的"+SOUP_SEALS[soupStamp]+"票夹回柜台了。再跑一回，不另收钱。" : "只付首单。") +
        "当面领热汤，全程步行。雨天去晾衣街贴纸封，或继续往南到蓝布里扣夹环。上东梯找罗阿鹭。",
        soupStamp ? 0 : 216, 390 + Math.ceil(d/1.7), {...SOUP_SHOP,d}, 2.2));
      offerSet = result;
      return result;
    }
    function accept(id) {
      if (job) return failure("先完成或退掉手上这单。");
      const card = offerSet.find(o => o.id === id);
      if (!card || !player) return failure("这单已撤，刷新后再看看。");
      if (card.kind === "dispatch" && draft) return failure("先把上一条草稿发布或丢掉。");
      const chosen = offers().find(o => o.id === card.id);
      if (!chosen) return failure("换班了，平台刚发了新一批单。");
      job = {...chosen, id: "phone-job-" + (++orderNo), since: now, until: now + chosen.seconds,
        travelled: 0, stain: 0, previousSpeed: 0, minTravel: .55 * distance(chosen.target, player)};
      if (!job.target) job.minTravel = 0;
      offerSet = [];
      options.markers?.(markers());
      if (job.target) locate("job");
      note("已接单：" + job.title + " · " + (job.target ? job.target.name : "找一辆车"));
      return success("已接单。");
    }
    function finish(reason) {
      if (!job) return failure("当前没有订单。");
      const old = job;
      job = null;
      if (destination === old.id) { options.clearWaypoint?.(old.id); destination = null; }
      options.markers?.([]);
      if (reason) {
        const held=old.kind==="soup"&&old.soup&&old.soup.phase!=="shop";
        const line=held ? reason+" · 原盒已退回合興" : reason;
        note(line); return success(line);
      }
      if (old.kind==="soup") {
        const first=!soupStamp, reward=first ? Math.max(0,old.reward-old.soup.loss) : 0;
        soupStamp=old.soup.seal||"plain";soupCode=old.soup.code;
        const thanks=soupStamp==="ring"?"我妈总说夹子丢了，原来还能送汤！":
          soupStamp==="paper"?"好干爽的纸。明天拿它包两粒糖还给老板。":"汤还冒着气。再晚点儿，面都泡发了。";
        if(first){
          done++;book(old.title,reward);
          news({kind:"delivery",title:"晒台收汤了",...player,personal:true,author:"罗阿鹭",body:thanks});
        }
        persist();
        const line="阿鹭「"+thanks+"」"+(first?" +"+money(reward):" · 回访已签收");
        note(line,6);return success(line);
      }
      const reward = Math.round(old.reward * (1 - old.stain));
      done++;
      book(old.title, reward);
      news({kind: old.kind, title: old.title + " · 已签收", ...player, personal: true, author: "拼命送值班室",
        body: (old.target?.name || district) + "，跑腿费 " + money(reward) + (old.stain ? "，汤洒了点。" : "，准时。")});
      persist();
      const message = "签收成功 +" + money(reward) + (old.stain ? " · 晃洒扣了 " + money(old.reward - reward) : "");
      note(message, 6); return success(message);
    }
    function soupOrder() {
      const stamp=soupStamp?{seal:soupStamp,code:soupCode}:null;
      if(job?.kind==="soup")return {id:job.id,stamp};
      return stamp&&distance(player,SOUP_SHOP)<150 ? {stamp} : null;
    }
    function followSoup(s) {
      if(!s||s.id!==job.id)return;
      if(s.phase==="returned"){finish(s.reason||"已撤单");return;}
      if(s.phase==="signed"){
        // Accept only the Worker transition from this very order's live code check.
        if(job.soup?.phase!=="check"||s.code!==job.soup.code||!["36","63"].includes(s.code)||
           s.seal!==job.soup.seal||s.serial!==job.soup.serial+1||
           s.speaker!=="north-covered-gallery-drying-deck-walk-0"||!Number.isInteger(s.loss)||s.loss<0||s.loss>56||
           (s.seal!==""&&s.seal!=="paper"&&s.seal!=="ring")||(s.rain&&!s.seal))return;
        job.soup=s;finish();return;
      }
      job.soup=s;
      if(point(s.target)&&(s.target.x!==job.target.x||s.target.z!==job.target.z||s.target.name!==job.target.name)){
        job.target=s.target;
        options.markers?.(markers());
        if(destination===job.id&&options.following?.(job.id)!==false)locate("job");
      }
    }
    function drive(dt, step, jump, soup) {
      if (!job) return;
      if (now > job.until) { finish("订单超时，平台已退单。"); return; }
      if (jump) { finish("位置被重置，这单已取消。"); return; }
      if(job.kind==="soup"){followSoup(soup);return;}
      const speed = step / Math.max(.01, dt);
      if (job.kind === "ride") {
        if (vehicle && /^(cycle|car|bus|bus-drive|truck|bike|motorcycle|van|cab|taxi|scooter|street|road|auto|forklift|excavator|kart|tricycle|tractor)$/.test(vehicle.kind)) {
          job.travelled += step;
        }
        if (job.travelled >= job.goal) finish();
      } else if (job.kind === "delivery") {
        job.travelled += step;
        if (dt > 0 && speed > 12) job.stain += dt * .018;
        if (dt > 0 && job.previousSpeed > 10 && speed < 3) job.stain += .075;
        job.stain = Math.min(.62, job.stain);
        if (dt > 0) job.previousSpeed = speed;
        const near = distance(job.target, player) <= job.radius;
        const level = !finite(job.target.y) || !finite(player?.y) || Math.abs(player.y - job.target.y) < 5;
        if (near && level && job.travelled >= job.minTravel && speed < 3.8) finish();
      }
    }
    function resetTrip() {
      if (job) finish("出发点已重设，这单已取消。");
      if (recording) stopRecording(false);
    }
    function jobLabel() {
      if (!job) return "";
      const left = Math.ceil(job.until - now) + " 秒";
      const d = distance(job.target, player);
      let hint = job.target?.name + " " + metres(d);
      if (job.kind==="soup" && job.soup) {
        const s=job.soup;
        // The existing E / touch control owns its verb. An older mission
        // or boarding action can take precedence over the delivery.
        if(s.hint)return s.hint;
        if(s.phase!=="shop")hint=(s.seal?SOUP_SEALS[s.seal]:s.rain?"雨单":"原盖")+" "+s.code+" · "+hint;
      }
      if (job.kind === "ride") hint = "驾车 " + Math.floor(job.travelled) + " / " + job.goal + " m";
      if (job.kind === "delivery" && d <= job.radius) hint = "到店 · 慢下来，等签收";
      if (job.kind === "dispatch" && d <= job.radius) hint = draft?.order === job.id ? "打开抖抽象发布" : "用手机拍 4 秒";
      return hint + " · " + left;
    }
    function track(id) {
      const task = latest.tasks?.find(t => t.id === id && t.status !== "complete");
      if (!task || !options.track) return failure("这条街坊任务暂时不能追踪。");
      options.track(id);
      return success("已追踪：" + task.title);
    }
    function startRecording() {
      if (!player) return failure("等路面载入后再拍。");
      if (recording) return failure("镜头还在录。");
      if (draft) return failure("先处理上一条草稿。");
      recording = {id: nextId("film"), start: now, spot: {...player}, walked: 0, location: district,
        angle: 0, mood: "", event: null, vehicle: false, order: job?.kind === "dispatch" ? job.id : null};
      watchCamera(0);
      return success("开始拍摄");
    }
    function watchCamera(step) {
      if (!recording) return;
      recording.walked += step;
      if (vehicle) recording.vehicle = true;
      if (job?.id !== recording.order || distance(player, job?.target) > job?.radius) recording.order = null;
      if (active && distance(player, active) <= 90) recording.event = {id: active.id, title: active.title};
      else if (recentScene && now - recentScene.at < 12 && distance(recentScene.spot, player) <= 65) recording.event = recentScene;
      else if (lastSeenWeather) recording.mood = lastSeenWeather;
      if (lastCrowd > 0) recording.mood = "纠察 " + lastCrowd + " 星";
    }
    function stopRecording(valid = true) {
      if (!recording) return failure("当前没在拍摄。");
      const r = recording;
      recording = null;
      if (!valid || now - r.start < RECORD_TIME - .005) {
        note("这段没录全，镜头已清空。");
        return failure("这段没录全，重新拍一条吧。");
      }
      const moving = r.walked > 3 || r.angle > 1.25;
      const same = lastPlace && distance(lastPlace, r.spot) < 42 && now - lastPlace.at < 55 &&
        (lastPlace.subject === (r.event?.id || r.mood) || !r.event && !r.mood);
      const rarity = (r.event ? 5 : 0) + (r.vehicle ? 2 : 0) + (moving ? 1 : 0) + (r.mood ? 2 : 0);
      const multiplier = same ? .12 : 1;
      const label = r.event?.title || (r.mood ? "偶遇" + r.mood : r.vehicle ? "坐我的车兜一圈" :
        moving ? "这条街，一口气走给你看" : "不赶时间的人才看得到");
      draft = {id: r.id, spot: r.spot, subject: r.event?.id || r.mood, order: r.order, title: r.location + " · " + label,
        caption: (same ? "同一机位，推荐量下降。" : "") + (r.event ? "拍到了街头现场。" : "街头实拍。") +
          (r.vehicle ? " 车载镜头。" : "") + (moving ? " 移动跟拍。" : ""),
        fans: Math.round((960 + rarity * 2680 + tag(label) % 420) * multiplier),
        reward: Math.ceil((17 + 9 * rarity) * multiplier)};
      note("拍好了！打开抖抽象预览，再决定发不发。", 7);
      return success("草稿已保存。");
    }
    function discard() {
      if (!draft) return failure("没有待删草稿。");
      draft = null; return success("草稿已丢掉。");
    }
    function publish() {
      if (!draft) return failure("没有可发布的草稿。");
      const r = draft;
      draft = null;
      const before = fans;
      sent++; fans = Math.min(CAP, fans + r.fans);
      book("抖抽象 · 广告分成", r.reward);
      lastPlace = {...r.spot, subject: r.subject, at: now};
      const lastPost = news({kind: "clip", title: r.title, body: r.caption, author: "我", clip: r.id, personal: true,
        ...r.spot, noShock: !r.subject});
      lastPost.views = r.fans * 9 + 117;
      let message = "涨粉 " + number(r.fans) + " · 广告费 +" + money(r.reward);
      if (job && r.order === job.id && job.kind === "dispatch" && now <= job.until) message += " · " + finish().message;
      if (before <= 100000 && fans > 100000) message += " · 破十万了！出门小心应援团。";
      persist(); note(message, 6); return success(message);
    }
    function switchStation(channel) {
      if (!Number.isInteger(channel) || channel < -1 || channel >= CHANNELS.length) return failure("这个频率只有沙沙声。");
      station = channel; tuned = now;
      if (station === 0 && bulletin[0] && now - bulletin[0].due < 20) stationNews = bulletin[0];
      return success(station < 0 ? "电台已关。" : "正在收听 FM " + CHANNELS[station].freq + "，收起手机继续听。");
    }
    function radio() {
      const source = CHANNELS[station];
      if (!source) return null;
      const i = Math.floor((now - tuned) / 11) % source.lines.length;
      const news = station === 0 && stationNews && now - stationNews.due < 13 ? stationNews : null;
      return {index: station, freq: source.freq, name: source.name,
        line: news ? "一分钟前 · " + news.title + (news.body ? "。 " + news.body : "") : source.lines[i]};
    }
    function frame(value) {
      if (!value || !finite(value.time)) return;
      const dt = previous === null ? 0 : Math.max(0, value.time - previous);
      const reset = previous !== null && value.time + .001 < previous;
      const current = point(value.player) || (value.state ? point({x: value.state[0], y: value.state[1], z: value.state[2]}) : null);
      const movement = current && player ? distance(current, player) : 0;
      const jump = reset || movement > Math.max(10, 92 * dt + 3) || (dt <= 0 && movement > .2);
      previous = value.time; now += dt;
      if (current) player = current;
      vehicle = value.vehicle || null;
      lastCrowd = value.sandbox?.wanted || 0;
      if (player && options.district && (!latest.districtPoint || distance(player, latest.districtPoint) >= 6)) {
        district = text(options.district(player.x, player.z), 28) || "本城";
        latest.districtPoint = player;
      }
      if (value.clock?.text) latest.time = text(value.clock.text, 12);
      if (value.interaction?.tasks) {
        if (latest.tasks) for (const t of value.interaction.tasks) {
          if (t.status === "complete" && latest.tasks.some(p => p.id === t.id && p.status !== "complete"))
            news({kind: "mission", title: t.title + " · 街坊签了字", body: text(t.instruction), ...player, personal: true});
        }
        latest.tasks = value.interaction.tasks;
        latest.tracked = value.interaction.trackedTaskId;
      }
      if (now >= nextTick) {
        // Never spin on a host clock reset / corrupt timestamp.
        const n = Math.min(32, Math.floor((now - nextTick) / 8) + 1);
        for (let i = 0; i < n; i++) marketTick();
        nextTick = Math.floor(now / 8) * 8 + 8;
      }
      react(value);
      if (job) drive(dt, movement, jump, value.soup);
      if (recording) {
        if (jump || value.tsunamiFeed || value.visitorPlayback || value.photo) stopRecording(false);
        else {
          const yaw = value.player?.yaw ?? value.state?.[3];
          if (finite(yaw)) {
            if (finite(recording.yaw)) recording.angle += Math.abs(Math.atan2(Math.sin(yaw - recording.yaw), Math.cos(yaw - recording.yaw)));
            recording.yaw = yaw;
          }
          watchCamera(movement);
        }
      }
      while (pending.length && pending[0].due <= now + .001) {
        const item = pending.shift();
        prepend(bulletin, item, 8);
        if (!stationNews || now - stationNews.due >= 6 || item.personal || !stationNews.personal) stationNews = item;
      }
    }
    function view() {
      const market = assets.map(a => ({...a, history: a.history.slice(), close: proceeds(a), profit: proceeds(a) - a.basis}));
      return {cash, fans, sent, done, now, district, time: latest.time || "00:00", wanted: lastCrowd || 0, station, radio: radio(),
        active: active && {...active}, job: job && {...job, hint: jobLabel()}, recording: recording && {...recording},
        draft: draft && {...draft}, jobs: offers(), assets: market, credits: cash + market.reduce((v,a) => v + a.close, 0),
        ledger: ledger.slice(), news: bulletin.slice(), tasks: latest.tasks || [], tracked: latest.tracked || null,
        posts: posts.map(p => ({...p, age: elapsed(p.at)})), next: Math.ceil(nextTick - now)};
    }
    return {frame, report, view, save, markers, locate, trade, buyMart, accept, soupOrder, track, startRecording, stopRecording, publish, discard, resetTrip,
      cancel: () => finish("已退单，不扣钱。"), switchStation, radio, jobLabel,
      cash: () => cash, famous: () => fans > 100000, time: () => now,
      recording: () => recording && {id: recording.id, elapsed: now - recording.start},
      hasDraft: () => !!draft};
  }

  /* One antenna for the whole route. The synthesizer is created by a click
   * only; a language voice is optional and must advertise local playback. */
  function receiver(win, readSound) {
    let ctx, bus, station = -1, beat = 0, cursor = 0, interval = null;
    let speech = null, voiceOn = false, spoken = "", dead = false;
    const scales = [[60,64,67,72], [40,43,47,49], [55,59,62,64,67], [45,45,52,55,57,52,48,52]];
    const bpm = [82,64,100,132];
    function localVoice() {
      try { return win.speechSynthesis?.getVoices?.().find(v => v.localService === true && /^zh/i.test(v.lang)); }
      catch { return null; }
    }
    function hush() {
      if (speech) {
        const old = speech;
        speech = null;
        old.onend = old.onerror = null;
        win.speechSynthesis?.cancel();
      }
    }
    function speak(line, volume) {
      if (!voiceOn || station === 3 || spoken === line || !line) return;
      const voice = localVoice(), api = win.speechSynthesis;
      if (!voice || !win.SpeechSynthesisUtterance || api.speaking || api.pending) return;
      try {
        const item = new win.SpeechSynthesisUtterance(line.slice(0, 90));
        item.voice = voice; item.lang = voice.lang; item.volume = volume;
        item.rate = station === 1 ? .98 : 1.14;
        item.onend = item.onerror = () => { if (speech === item) speech = null; };
        speech = item; api.speak(item); spoken = line;
      } catch { speech = null; }
    }
    function tone(midi, when, length, peak, type, kick) {
      const osc = ctx.createOscillator(), amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(kick ? 152 : 440 * Math.pow(2, (midi - 69) / 12), when);
      if (kick) osc.frequency.exponentialRampToValueAtTime(38, when + .095);
      amp.gain.setValueAtTime(.0001, when);
      amp.gain.exponentialRampToValueAtTime(peak, when + .009);
      amp.gain.exponentialRampToValueAtTime(.0001, when + length);
      osc.connect(amp); amp.connect(bus);
      osc.start(when); osc.stop(when + length + .025);
      osc.onended = () => {osc.disconnect(); amp.disconnect();};
    }
    function schedule() {
      if (dead || !ctx || station < 0 || ctx.state !== "running") return;
      const step = 30 / bpm[station], scale = scales[station];
      if (cursor < ctx.currentTime) cursor = ctx.currentTime + .01;
      while (cursor < ctx.currentTime + .16) {
        const index = (beat + Math.floor(beat / 8) * 3) % scale.length;
        const note = scale[index] + (Math.floor(beat / 16) % 4 === 2 ? 5 : 0);
        if (station === 3) {
          if (beat % 2 === 0) tone(0, cursor, .17, .19, "sine", true);
          tone(note + 12, cursor + .015, .16, .083, "triangle");
          if (beat % 4 === 3) tone(note + 24, cursor + step / 2, .098, .045, "square");
        } else if (beat % 16 < 3 || station === 1 && beat % 4 === 0 || station === 2 && beat % 4 === 2) {
          tone(note, cursor, .43, .076, station === 2 ? "triangle" : "sine");
          if (beat % 16 === 0) tone(note - 12, cursor, .94, .065, "sine");
        }
        beat++; cursor += step;
      }
    }
    function openContext() {
      const Audio = win.AudioContext || win.webkitAudioContext;
      if (ctx || !Audio || dead) return;
      try {
        ctx = new Audio();
        bus = ctx.createGain(); bus.gain.value = 0;
        bus.connect(ctx.destination);
      } catch { ctx = bus = null; }
    }
    function sync(program, gesture = false) {
      if (dead) return;
      const next = program?.index ?? -1;
      const sound = readSound?.() || {};
      const volume = finite(sound.volume) ? bound(sound.volume, 0, 1) : .55;
      const audible = next >= 0 && !sound.muted && !sound.paused && volume > 0 && !win.document.hidden;
      if (gesture && next >= 0) {
        openContext();
        if (ctx?.state === "suspended") ctx.resume().catch(() => {});
      }
      if (station !== next) {
        station = next; beat = 0; cursor = 0; spoken = ""; hush();
      }
      if (bus) bus.gain.setTargetAtTime(audible ? volume * .65 : 0, ctx.currentTime, .013);
      if (!audible) {
        if (interval !== null) { win.clearInterval(interval); interval = null; }
        if (station < 0 && ctx?.state === "running") ctx.suspend().catch(() => {});
        hush(); return;
      }
      if (ctx && interval === null) {
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        cursor = ctx.currentTime; schedule();
        interval = win.setInterval(schedule, 88);
      }
      speak(program.line, volume);
    }
    return {
      sync, localVoice, voice: () => voiceOn, enabled: () => !!ctx,
      toggleVoice() { voiceOn = !!localVoice() && !voiceOn; spoken = ""; if (!voiceOn) hush(); },
      dispose() {
        if (dead) return;
        dead = true; hush();
        if (interval !== null) win.clearInterval(interval);
        bus?.disconnect(); ctx?.close().catch(() => {});
        bus = ctx = null;
      }
    };
  }

  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
  const iconPaths = {
    home: '<path d="m3 11 9-8 9 8v10h-6v-7H9v7H3Z"/>',
    close: '<path d="M5 5l14 14M5 19 19 5"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    feed: '<rect x="3" y="4" width="18" height="16" rx="5"/><path d="m10 9 5 3-5 3Z"/>',
    jobs: '<path d="m3 8 9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9M7.5 5.5l9 5"/>',
    market: '<path d="M3 3v17h18M6 15l5-6 4 3 6-7m-5 0h5v5"/>',
    radio: '<rect x="3" y="8" width="18" height="13" rx="3"/><path d="m5 8 13-5M15 12h3m-3 4h3"/><circle cx="9" cy="14.5" r="3"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    rec: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
    phone: '<rect x="5" y="2" width="14" height="20" rx="4"/><path d="M10 18h4M11 5h2"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    play: '<path d="M6 4v16l14-8Z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    iconPaths[name] + '</svg>';
  function button(action, inner, value = "", className = "", attributes = "") {
    return '<button type="button" data-cs-phone-action="' + action + '" data-value="' + esc(value) +
      '" class="' + className + '" ' + attributes + '>' + inner + '</button>';
  }
  const muted = txt => '<p class="p5-soft">' + esc(txt) + '</p>';
  const section = (label, mark = "") => '<div class="p5-brow"><strong>' + esc(label) + '</strong><span>' + esc(mark) + '</span></div>';
  const SHORT_LABEL = {home:"首页", market:"交易所", radio:"电台"};
  const APPS = {home: "偏门通讯", feed: "抖抽象", jobs: "拼命送", market: "割韭菜交易所", radio: "本地电台"};
  function skyline() {
    // A pocket-sized two-tower skyline: the radio beacon is the home button.
    return '<svg class="p5-sky" viewBox="0 0 330 143" preserveAspectRatio="xMidYMax slice" fill="none" aria-hidden="true">' +
      '<circle cx="259" cy="61" r="42" fill="#ffd77a"/><path d="M0 125 55 99l50 9 55-38 46 14 71-23 53 18v64H0Z" fill="#949eda"/>' +
      '<path d="M0 98h13V86h22v23h12V70h21v40h28V84h21v13h20V74h23v39h15V90h18V58h14v19h14V50h23v37h16V60h17v39h20V80h33v63H0Z" fill="#4e5ca1"/>' +
      '<path d="M0 121h8v-12h26v13h26V98h14v22h17v-10h26v15h31V95h37v19h23V91h25v29h27v-13h25V88h13v24h32v31H0Z" fill="#282f58"/>' +
      '<path d="M230 139 254 24l24 115m-39-43h30l-35 25h40l-34-25m14-72V7m-7 24h14" stroke="#202649" stroke-width="3"/>' +
      '<g fill="#ffe58e"><path d="M153 101h5v6h-5zm9 0h5v6h-5zm-62 14h5v6h-5zm115-16h5v8h-5zm7 0h5v8h-5z"/><circle cx="254" cy="10" r="4"/></g></svg>';
  }
  function dashboard(v) {
    let html = '<div class="p5-wall">' + skyline() + '<div><span>PM / 频道 05</span><b>' + esc(v.district) +
      '</b><small>' + esc(v.wanted ? "纠察 " + v.wanted + " 星" : "街头在线") + '</small></div></div>';
    html += '<div class="p5-split">' + button("app", '<span>钱包</span><b>' + money(v.cash) + '</b>', "market", "p5-stat") +
      button("app", '<span>粉丝' + (v.fans > 100000 ? " · 应援团出没" : "") + '</span><b>' + number(v.fans) + '</b>', "feed", "p5-stat") + '</div>';
    if (v.job) html += button("app", icon("jobs") + '<span><b>' + esc(v.job.title) + '</b><small>' + esc(v.job.hint) + '</small></span>' + icon("next"), "jobs", "p5-row");
    if (v.active) html += button("locate", icon("pin") + '<span><b>' + esc(v.active.title) + '</b><small>导航到现场 · 余 ' + Math.ceil(v.active.seconds) + ' 秒</small></span>' + icon("next"), "active", "p5-row");
    if (!v.job && !v.active && v.jobs.length) {
      const hot = v.jobs[0];
      html += section("刚好顺路", "拼命送");
      html += button("app", icon("jobs") + '<span><b>' + esc(hot.title) + '</b><small>' +
        esc(hot.target?.name || "就近发车") + (hot.target?.d ? " · " + metres(hot.target.d) : "") +
        '</small></span><b class="p5-pay">+' + number(hot.reward) + '</b>', "jobs", "p5-row");
    }
    const soup=v.jobs.find(j=>j.kind==="soup"&&j.reward);
    if(soup)html+=button("soup",icon("jobs")+'<span><b>'+esc(soup.title)+'</b><small>榕桥手递 · '+metres(soup.target.d)+'</small></span>'+icon("next"),"jobs","p5-row");
    if (v.posts.length) {
      html += section("正在热议", "本城");
      html += postRow(v.posts[0], 1);
    }
    html += captureButton(v);
    html += muted(v.fans > 100000 ? "粉丝过十万，街上有人在等你的合照。" : "拍街头奇观涨粉。破十万，就有人追着你合照。");
    if (v.radio || !v.posts.length) {
      const station = v.radio || CHANNELS[0];
      html += button("app", icon("radio") + '<span><b>FM ' + esc(station.freq + " · " + station.name) +
        '</b><small>' + esc(v.radio ? station.line : "专播一分钟前的街头动静，点这里调台。") + '</small></span>' + icon("next"), "radio", "p5-row");
    }
    return html;
  }
  function captureButton(v) {
    return v.recording ? button("close", icon("rec") + "收起手机继续拍", "", "p5-primary") :
      v.draft ? button("preview", icon("feed") + "看草稿 · 待发布", "", "p5-primary") :
        button("record", icon("rec") + "举起手机拍 4 秒", "", "p5-primary");
  }
  function postRow(p, i) {
    return button("post", '<em>' + String(i).padStart(2, "0") + '</em><span><b>' + esc(p.title) + '</b><small>' +
      esc(p.author) + ' · ' + (p.age < 60 ? p.age + " 秒前" : Math.floor(p.age / 60) + " 分钟前") +
      ' · ' + number(p.views) + ' 次播放</small></span>' + icon("next"), p.id, "p5-row p5-trend");
  }
  function screen(kind, playing) {
    return '<div class="p5-view"><canvas data-phone-player width="640" height="360" aria-label="' + esc(kind) + '"></canvas>' +
      '<small>' + esc(kind) + '</small>' + button("play", icon(playing ? "pause" : "play"), "", "p5-play",
        'aria-label="' + (playing ? "暂停短片" : "播放短片") + '"') +
      '<div class="p5-progress"><i></i></div></div>';
  }
  function feed(v, selected, clips, playing) {
    let html = "";
    if (selected === "draft" && v.draft) {
      const r = v.draft;
      html = screen("我的草稿 · 4 秒", playing) + '<h3>' + esc(r.title) + '</h3>' + muted(r.caption) +
        section("预计涨粉 +" + number(r.fans), "广告费 +" + money(r.reward)) +
        button("publish", "发布到本城", "", "p5-primary") + button("discard", "丢掉重拍", "", "p5-line");
      if (r.order && v.job?.id === r.order) html += muted("这条也符合拼命送的街拍要求，发布即可交单。");
      return html + muted("只在这个单机世界里播放。草稿和短片退出游戏后清空。");
    }
    const post = selected && v.posts.find(p => p.id === selected);
    if (post) {
      const actual = clips.has(post.clip || post.id);
      html = screen(actual ? post.clip ? "本城实拍" : "现场街景" : "新闻动画", playing) +
        '<h3>' + esc(post.title) + '</h3>' + muted(post.author + " · " + number(post.views) + " 次播放") +
        '<p>' + esc(post.body) + '</p><blockquote><small>热评 / 住在隔壁</small>' + esc(post.comment) + '</blockquote>';
      if (post.spot) html += button("locate", icon("pin") + "标记事发地点", post.id, "p5-line");
      if (post.moves.length) html += button("asset", icon("market") + esc(post.moves[0].name) + " " + signed(post.moves[0].delta) + " 钞", post.moves[0].id, "p5-line");
      return html + captureButton(v);
    }
    html += '<div class="p5-split"><div class="p5-stat"><span>粉丝</span><b>' + number(v.fans) + '</b></div>' +
      '<div class="p5-stat"><span>已发布</span><b>' + number(v.sent) + ' 条</b></div></div>' + captureButton(v);
    if (v.active) html += button("locate", icon("pin") + '<span><b>' + esc(v.active.title) + '</b><small>标记正在发生的奇观</small></span>' + icon("next"), "active", "p5-row");
    html += section("同城热搜", "最新优先");
    html += v.posts.length ? v.posts.map((p,i) => postRow(p,i+1)).join("") :
      muted("街坊还没来得及发。去街上逛一圈，或者抢个首发？");
    return html + muted("只在本地流转。离开城市后，保留钱包和粉丝，清空短片。");
  }
  function market(v, id, quantity) {
    const selected = v.assets.find(a => a.id === id) || v.assets[0];
    let html = '<div class="p5-split"><div class="p5-stat"><span>手头纸钞</span><b>' + money(v.cash) +
      '</b></div><div class="p5-stat"><span>含持单总计</span><b>' + money(v.credits) + '</b></div></div>';
    html += '<div class="p5-list p5-quotes">';
    for (const a of v.assets) {
      html += button("asset", '<span>' + a.name + (a.qty ? " · " + a.qty : "") + '</span><b>' + number(a.price) +
        ' <small class="' + (a.delta < 0 ? "p5-fall" : "p5-rise") + '">' + signed(a.delta) + '</small></b>', a.id, "p5-stat",
        'aria-pressed="' + (a.id === selected.id) + '"');
    }
    html += '</div><div class="p5-ticket">';
    const a = selected, series = a.history.length === 1 ? [a.price, a.price] : a.history;
    const low = Math.min(...series) - 1, high = Math.max(...series) + 1;
    const pts = series.map((p,i) => (i * 270 / (series.length - 1)).toFixed(1) + "," + (50 - 46 * (p - low) / (high - low)).toFixed(1)).join(" ");
    html += section(a.name + " / " + money(a.price), v.next + " 秒后变价") +
      '<svg class="p5-chart" viewBox="0 0 270 55" role="img" aria-label="最近价位 ' + series.join("、") + '">' +
      '<path d="M0 4h270M0 27h270M0 50h270" stroke="currentColor" opacity=".2"/>' +
      '<polyline points="' + pts + '" stroke="currentColor" stroke-linejoin="round" stroke-width="2.5" fill="none"/></svg>' +
      muted("最近变动：" + a.note);
    if (a.qty) html += section((isShort(a) ? "反向" : "持有") + " × " + a.qty, "浮动 " + signed(a.profit) + " 钞") +
      button("trade", (isShort(a) ? "平仓" : "全部卖出") + " · 收回 " + money(a.close), "close", "p5-line");
    html += '<div class="p5-choice">' + [1,5,10].map(q => button("count", q + " 份", q, "",
      'aria-pressed="' + (q === quantity) + '"')).join("") + '</div>';
    const cost = quantity * a.price;
    html += '<div class="p5-split">' +
      button("trade", "买入 " + number(cost), "long", "p5-primary", isShort(a) || cost > v.cash ? "disabled" : "") +
      button("trade", "反向押 " + number(cost), "short", "p5-line", a.side === "long" || cost > v.cash ? "disabled" : "") + '</div>';
    if (cost > v.cash) html += muted("这笔还差 " + money(cost - v.cash) + "。拍一段街景或接单补贴钱包。");
    html += '</div>' + muted(a.motto) +
      muted("只收游戏纸钞。街头事件会改价，收起手机后每 8 秒再变价。反向单跌了赚、涨了赔，最多扣光押金。");
    if (v.ledger.length) html += section("近账", "本次游戏") + v.ledger.map(row => section(row.label, signed(row.change))).join("");
    return html;
  }
  function orders(v) {
    let html = "";
    if (v.job) {
      const j = v.job;
      html = '<div class="p5-ticket">' + section("进行中", "最高 " + money(j.reward)) +
        '<h3>' + esc(j.title) + '</h3><p>' + esc(j.task) + '</p><b>' + esc(j.hint) + '</b>';
      if (j.stain) html += muted("洒汤损失 " + Math.round(j.stain * 100) + "%");
      if (j.soup && j.soup.phase!=="shop") {
        html+=section("罗阿鹭 · "+j.soup.code,SOUP_SEALS[j.soup.seal||"plain"]) +
          muted("碗沿水痕 "+j.soup.wet+" · 晃洒 "+j.soup.rattle+(j.reward?" · 小费损失 "+money(j.soup.loss):"")) +
          muted("停下，面向晾衣人核名。转向选绳上的票号，再点互动递票。退单或换车会退回原盒。");
      }
      if (j.kind === "dispatch") html += captureButton(v);
      if (j.target) html += button("locate", icon("pin") + "重新导航", "job", "p5-line");
      html += button("cancel", "退掉这单", "", "p5-line") + '</div>';
    } else {
      html += section("本班悬赏", "已签收 " + v.done + " 单");
      for (const j of v.jobs) {
        html += '<div class="p5-ticket">' + section(({delivery: "极速外卖", dispatch: "街头记者", ride: "黑车代驾", soup: "榕桥手递"})[j.kind], j.seconds + " 秒") +
          '<h3>' + esc(j.title) + '</h3>' + (j.target ? '<p>' + esc(j.target.name) + (j.target.d ? " · " + metres(j.target.d) : "") + '</p>' : "") +
          muted(j.task) + button("accept", j.reward ? "接单 · +" + money(j.reward) : "回访 · 再送一碗", j.id, "p5-primary") + '</div>';
      }
      html += muted("接单时从所在街口出发。每 75 秒换一班，使用「返回出发位置」会自动退单。");
    }
    const native = v.tasks.filter(t => t.status !== "complete");
    if (native.length) html += '<details><summary>街坊委托 · ' + native.length + ' 条</summary>' +
      native.map(t => button("track", icon("pin") + '<span><b>' + esc(t.title) + '</b><small>' +
        esc(t.id === v.tracked ? "正在追踪" : t.instruction) + '</small></span>' + icon("next"), t.id, "p5-row")).join("") + '</details>';
    return html;
  }
  function radioPage(v, audio, sound) {
    const r = v.radio;
    let html = '<div class="p5-tuner"><span>FM / ' + (r ? "接收中" : "未开机") + '</span><b>' +
      (r ? r.freq : "—.—") + ' <small>MHz</small></b><div class="p5-scale"><i style="left:' +
      (r ? Math.round((Number(r.freq) - 88) * 4.9) : 0) + '%"></i></div><p>' +
      esc(r?.line || "选个台，再收起手机。开车、走路都能听。") + '</p></div>';
    html += CHANNELS.map((s,i) => button("tune", '<b>' + s.freq + '</b><span>' + s.name + '</span>' +
      (i === v.station ? icon("pause") : icon("play")), i, "p5-row p5-fm", 'aria-pressed="' + (i === v.station) + '"')).join("");
    if (r) html += button("tune", "关闭电台", -1, "p5-line");
    const voice = audio.localVoice();
    if (voice) html += button("voice", audio.voice() ? "本机中文播音：开" : "本机中文播音：关", "", "p5-line",
      'aria-pressed="' + audio.voice() + '"');
    html += muted(sound?.muted || !sound?.volume && sound?.volume === 0 ? "城市声音已静音，仍会显示字幕。" :
      !voice ? "这台设备没有可用的本地中文语音，节目用字幕播出。" : "开启播音后，前三台使用设备内置中文语音。");
    if (r && !audio.enabled()) html += muted("此设备无法合成配乐，保留节目字幕。");
    html += muted("99.6 专门播报一分钟前的街头动静。按 [ 或 ] 换台。");
    if (v.news.length) html += section("一分钟前", "99.6 新闻回放") + v.news.map(n => muted(n.title)).join("");
    return html;
  }

  // Remote news is a labelled four-second animation derived from the actual
  // dispatch. Only nearby events and player recordings use the game canvas.
  function drawDispatch(g, post, t) {
    const kind = post.kind;
    const colors = ["#232449","#203658","#2a365c","#293d45"];
    const theme = tag(post.id) % 4;
    g.fillStyle = colors[theme]; g.fillRect(0,0,640,360);
    g.save();
    g.fillStyle = "#fde58b"; g.beginPath(); g.arc(482, 102, 61, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 17; i++) {
      const x = (i*56 - 155*t + 810) % 810 - 70, h = 65 + tag(post.title + i) % 106;
      g.fillStyle = i%3 === 0 ? "#576294" : "#445887"; g.fillRect(x,300-h,56,h);
      g.fillStyle = kind === "blackout" && t > .3 ? "#142947" : "#c5d1df";
      for (let row = 0; row < 3; row++) g.fillRect(x+8,316-h+row*19,22,7);
    }
    g.fillStyle = "#182039"; g.fillRect(0,266,640,94);
    g.fillStyle = "#ebf7eb";
    for (let i = 0; i < 14; i++) g.fillRect((i*74-511*t+900)%900-60,315,49,6);
    const f = t * 2 * Math.PI;
    const bx = 90 + 460*t, by = 229 + Math.sin(f*4)*7;
    g.translate(bx, by);
    if (kind === "duck") {
      g.fillStyle = "#ffce3a"; g.beginPath(); g.ellipse(0,-15,91,57,0,0,7); g.fill();
      g.beginPath(); g.arc(43,-82,44,0,7); g.fill();
      g.fillStyle = "#e67434"; g.fillRect(80,-84,43,17);
      g.fillStyle = "#232532"; g.beginPath(); g.arc(56,-93,5,0,7); g.fill();
    } else if (kind === "flock" || kind === "swarm") {
      for (let b = 0; b < 14; b++) {
        g.strokeStyle = b%2 ? "#edffff" : "#99f3ed"; g.lineWidth = 6;
        const x = Math.sin(f*2 + b)*140, y = Math.sin(f + b*33)*64-50;
        const amp = Math.sin(f*8 + b) * 12;
        g.beginPath(); g.moveTo(x-15, y+amp); g.lineTo(x,y); g.lineTo(x+15,y+amp); g.stroke();
      }
    } else if (kind === "cone" || kind === "tornado" || kind === "gravity") {
      if (kind === "gravity") g.rotate(f);
      g.fillStyle = "#ff8f55"; g.beginPath();g.moveTo(-49,10);g.lineTo(0,-119);g.lineTo(49,10);g.fill();
      g.fillStyle = "#fff8e7"; g.fillRect(-26,-57,52,19);g.fillRect(-57,7,114,13);
    } else {
      g.fillStyle = "#fbbd7a";g.fillRect(-55,-35,109,65);g.fillRect(-27,-68,52,38);
      g.fillStyle = "#0e1932";g.fillRect(-18,-59,37,28);
      for (const x of [-32,32]) {g.beginPath();g.arc(x,30,16,0,7);g.fill();}
      g.fillStyle = "#a6f2e2";g.fillRect(-14,-92,30,15);
    }
    g.restore();
    g.fillStyle = "#14243be8"; g.fillRect(16,267,608,69);
    g.fillStyle = "#f6fff6"; g.font = 'bold 24px ZineDisplay,sans-serif';
    const heading = Array.from(post.title).slice(0,23).join("");
    g.fillText(heading,32,296,570); g.font = '19px ZineDisplay,sans-serif';g.fillStyle = "#b9d6e8";
    const news = post.body || post.comment;
    g.fillText(Array.from(news).slice(0,31).join(""),32,324,570);
  }

  function mount(options) {
    const {root, stage, canvas} = options;
    const doc = root.ownerDocument, win = doc.defaultView;
    const controller = new win.AbortController();
    const listen = (node, type, fn, capture = false) => node.addEventListener(type, fn, {capture, signal:controller.signal});
    const make = (name, style, html) => {
      const el = doc.createElement(name); el.className = style || ""; if (html) el.innerHTML = html; return el;
    };
    let closed = false, page = "home", focusPost = null, selected = ASSETS[0].id, quantity = 1, playing = true;
    let notice = "", until = -1, nextHud = -1, lastLine = "", ready = false, local = true, lastSoundLine = "";
    let mediaTimer = 0, movie = null, writing = null, dismiss = false;
    const clips = new Map();
    const dialog = make("dialog", "cs-phone", '<section class="p5-shell">' +
      '<div class="p5-bar"><b data-phone-clock></b><i></i><span>本城 ▂▄▆</span></div>' +
      '<header>' + button("back", icon("back"), "", "p5-icon", 'aria-label="返回"') + '<h2 data-phone-title>偏门通讯</h2>' +
      button("close", icon("close"), "", "p5-icon", 'aria-label="收起手机" autofocus') + '</header>' +
      '<div class="p5-scroll" data-phone-content></div><output class="p5-toast" role="status" hidden></output>' +
      '<nav aria-label="手机应用">' + Object.entries(APPS).map(([key,label]) =>
        button("app", icon(key) + '<span>' + (SHORT_LABEL[key] || label) + '</span>', key)).join("") +
      '</nav><div class="p5-grip"></div></section>');
    dialog.dataset.csPhonePanel = ""; dialog.setAttribute("aria-label", "偏门通讯 · 游戏内手机");
    const title = dialog.querySelector("[data-phone-title]"), clock = dialog.querySelector("[data-phone-clock]");
    const body = dialog.querySelector("[data-phone-content]"), toast = dialog.querySelector("output");
    const back = dialog.querySelector('[data-cs-phone-action="back"]');
    const top = make("button", "cs-phone-open", icon("phone") + '<span>手机 (B)</span>');
    top.dataset.csPhone = ""; top.type = "button"; top.disabled = true;
    top.setAttribute("aria-haspopup","dialog"); top.setAttribute("aria-label","手机 (B)"); top.setAttribute("aria-keyshortcuts","B");
    const actions = stage.querySelector(".cs-stage-actions") || stage;
    actions.insertBefore(top, actions.querySelector("[data-cs-open-map]") || null);
    const hud = make("div", "cs-phone-road");
    hud.hidden = true; hud.dataset.csPhoneRoad = "";
    const lens = make("div","cs-phone-lens",'<i></i><i></i><i></i><i></i><div><b></b></div>');
    lens.setAttribute("aria-hidden","true"); lens.hidden = true;
    const meter = lens.querySelector("b");
    stage.append(lens,hud,dialog);
    const antenna = receiver(win, () => {
      const sound = options.sound?.() || {};
      return {...sound, paused: !!sound.paused && !dialog.open};
    });
    const motion = win.matchMedia?.("(prefers-reduced-motion: reduce)");
    let saved;
    try { saved = JSON.parse(win.localStorage.getItem(SAVE_KEY) || "null"); } catch { local = false; }
    function remember(state) {
      try { win.localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
      catch { local = false; }
    }
    function notify(message, life = 4) {
      notice = message; until = game.time() + life; nextHud = -1;
    }
    const game = create({...options, saved, save:remember, notify,
      district: options.district || win.CityShuttleCore?.district,
      autoRecord(id) {
        if (!writing && !game.recording() && !dialog.open) writing = {id, at:game.time(), frames:[], auto:true};
      }});
    function syncAudio(gesture = false) {
      if (closed) return;
      const program = game.radio();
      lastSoundLine = program?.line || "";
      antenna.sync(program, gesture === true);
      if (options.sound?.()?.paused) hud.hidden = lens.hidden = true;
      nextHud = -1;
    }
    function showResult(result) {
      if (!result) return;
      toast.textContent = result.message;
      toast.hidden = !result.message;
      toast.dataset.error = String(!result.ok);
    }
    function stopMovie() {
      if (mediaTimer) win.clearInterval(mediaTimer);
      mediaTimer = 0; movie = null;
    }
    function playMovie(el, clip, post) {
      const g = el.getContext("2d");
      if (!g) return;
      const progress = el.parentElement.querySelector(".p5-progress i");
      const duration = clip?.length || FRAME_COUNT;
      let index = 0;
      function draw() {
        if (!dialog.open || !el.isConnected) {stopMovie();return;}
        if (doc.hidden) return;
        if (clip?.length) g.drawImage(clip[index],0,0,640,360);
        else if (post) drawDispatch(g,post,index/duration);
        progress.style.width = (index+1)/duration*100 + "%";
        index = (index+1)%duration;
      }
      function run() {
        if (mediaTimer) win.clearInterval(mediaTimer);
        mediaTimer = playing ? win.setInterval(draw, 4000/duration) : 0;
      }
      movie = {run}; draw(); run();
    }
    function render(result, keepScroll = false) {
      stopMovie();
      const v = game.view(), previous = body.scrollTop;
      const focused = doc.activeElement?.closest?.("[data-cs-phone-action]");
      const key = focused && body.contains(focused) ? [focused.dataset.csPhoneAction, focused.dataset.value] : null;
      title.textContent = APPS[page];
      clock.textContent = v.time;
      back.disabled = page === "home";
      dialog.dataset.page = page;
      dialog.querySelectorAll("nav button").forEach(b => {
        b.setAttribute("aria-pressed", String(b.dataset.value === page));
      });
      playing = !motion?.matches;
      body.innerHTML = (page === "feed" ? feed(v,focusPost,clips,playing) :
        page === "market" ? market(v,selected,quantity) : page === "jobs" ? orders(v) :
          page === "radio" ? radioPage(v,antenna,options.sound?.()) : dashboard(v)) +
        (!local ? muted("浏览器没有提供本地存储，这次钱包只保留到退出。") : "");
      body.scrollTop = keepScroll ? previous : 0;
      if (keepScroll && key) {
        const next = Array.from(body.querySelectorAll("[data-cs-phone-action]")).find(b => b.dataset.csPhoneAction === key[0] && b.dataset.value === key[1]);
        if (next && !next.disabled) next.focus({preventScroll:true});
      }
      options.tuner?.(page === "home" ? body : null);
      // A shortcut in the replaced body can otherwise drop focus onto the site.
      if (dialog.open && !dialog.contains(doc.activeElement))
        dialog.querySelector('nav [aria-pressed="true"]')?.focus({preventScroll:true});
      const media = body.querySelector("[data-phone-player]");
      if (media) {
        const p = v.posts.find(row => row.id === focusPost);
        playMovie(media, clips.get(focusPost === "draft" ? v.draft?.id : p?.clip || p?.id), p);
      }
      toast.hidden = true; showResult(result);
    }
    function open(app) {
      if (closed || !ready || dialog.open || options.canOpen && !options.canOpen()) return false;
      if (typeof app === "string" && Object.hasOwn(APPS,app)) { page = app; focusPost = null; }
      else if (game.hasDraft()) { page = "feed"; focusPost = "draft"; }
      if (options.showPanel) { if (options.showPanel(dialog) === false) return false; }
      else dialog.showModal();
      dismiss = false; hud.hidden = lens.hidden = true; syncAudio(true); render(); return true;
    }
    function close() {
      if (!dialog.open || dismiss) return;
      dismiss = true; stopMovie(); dialog.close();
    }
    function launch(record) {
      if (!record.ok) { showResult(record); return; }
      const rec = game.recording();
      writing = {id:rec.id,at:game.time(),frames:[],auto:false};
      page = "feed"; focusPost = null; until = -1;
      close();
    }
    function tune(channel) {
      const chosen = game.radio()?.index === channel ? -1 : channel;
      const r = game.switchStation(chosen);
      syncAudio(true);
      if (dialog.open) render(r,true); else notify(chosen < 0 ? "电台已关" : "FM " + game.radio().freq + " · " + game.radio().name);
    }
    function action(e) {
      const b = e.target.closest("button[data-cs-phone-action]");
      if (!b || b.disabled || dismiss) return;
      const what = b.dataset.csPhoneAction, value = b.dataset.value;
      let result;
      switch (what) {
        case "close": close(); return;
        case "back":
          if (page === "feed" && focusPost) focusPost = null;
          else {page = "home"; focusPost = null;}
          break;
        case "app":
          if (!Object.hasOwn(APPS,value)) return;
          page = value; focusPost = null; break;
        case "soup": {
          page="jobs";focusPost=null;render();
          const offer=body.querySelector('[data-cs-phone-action="accept"][data-value^="order-soup-"]');
          if(offer){
            offer.focus({preventScroll:true});
            offer.closest(".p5-ticket").scrollIntoView({block:"center"});
          }
          return;
        }
        case "record": launch(game.startRecording()); return;
        case "post": page = "feed"; focusPost = value; break;
        case "preview": page = "feed"; focusPost = "draft"; break;
        case "play":
          if (!movie) return;
          playing = !playing; movie.run(); b.innerHTML = icon(playing ? "pause":"play");
          b.setAttribute("aria-label",playing ? "暂停短片" : "播放短片"); return;
        case "discard": {
          const id = game.view().draft?.id;
          result = game.discard(); if (id) clips.delete(id); focusPost = null; break;
        }
        case "publish": result = game.publish(); focusPost = null; break;
        case "locate": case "track": case "accept":
          result = what === "locate" ? game.locate(value) : what === "track" ? game.track(value) : game.accept(value);
          if (result.ok) { if (what !== "accept") notify(result.message);close();return; }
          if (what !== "accept") { showResult(result); return; }
          break;
        case "cancel": result = game.cancel(); break;
        case "asset": {
          const keep = page === "market";
          page = "market"; selected = value; quantity = 1; focusPost = null;render(null,keep);return;
        }
        case "count": quantity = Number(value);render(null,true);return;
        case "trade": result = game.trade(selected,value,quantity);render(result,true);return;
        case "tune": tune(Number(value));return;
        case "voice": antenna.toggleVoice();syncAudio(true);render(null,true);return;
        default: return;
      }
      render(result);
    }
    function paintRoad() {
      if (closed || dialog.open || options.sound?.()?.paused || options.canOpen && !options.canOpen()) {hud.hidden = lens.hidden = true;return;}
      const now = game.time(), r = game.recording(), job = game.jobLabel(), fm = game.radio();
      lens.hidden = !r;
      if (r) meter.style.width = Math.round(100 * Math.min(1, r.elapsed / RECORD_TIME)) + "%";
      const lines = [];
      if (r) lines.push("● 录制中 · " + Math.min(RECORD_TIME,r.elapsed).toFixed(1) + " / 4 秒");
      const soup=job&&game.soupOrder()?.id;
      if (soup && !r) lines.push(job);
      else if (now < until && !r) lines.push(notice);
      else if (job && !r) lines.push("拼命送 · " + job);
      if (fm && !r && now >= until && !(soup&&root.dataset.touch==="true")) {
        const compact = root.dataset.touch === "true";
        const chunk = compact ? (job ? 17 : 30) : 60;
        const offset = Math.floor(now / 4) % Math.ceil(fm.line.length / chunk) * chunk;
        lines.push("FM " + fm.freq + "　" + (offset ? "…" : "") + fm.line.slice(offset,offset+chunk) + (offset+chunk < fm.line.length ? "…" : ""));
      }
      const line = lines.join("\n");
      if (line !== lastLine) {lastLine = line; hud.textContent = line;}
      hud.hidden = !line; hud.dataset.recording = String(!!r);
      top.classList.toggle("has-draft",game.hasDraft());
      top.disabled = !ready;
    }
    function recordFrame() {
      const movie = writing;
      if (!movie) return;
      const now = game.time(), age = now - movie.at;
      if (!movie.auto && !game.recording()) { writing = null; return; }
      const interval = RECORD_TIME / FRAME_COUNT;
      if (movie.frames.length < FRAME_COUNT && movie.frames.length * interval <= age + .001) {
        try {
          if (!canvas.width || !canvas.height) throw new Error("No city surface");
          const shot = doc.createElement("canvas");
          shot.width = 320; shot.height = 180;
          const g = shot.getContext("2d",{alpha:false});
          if (!g) throw new Error("No 2D capture");
          g.fillStyle = "#111a28"; g.fillRect(0,0,320,180);
          const ratio = Math.min(320 / canvas.width,180 / canvas.height);
          const w = canvas.width * ratio, h = canvas.height * ratio;
          g.drawImage(canvas,0,0,canvas.width,canvas.height,(320-w)/2,(180-h)/2,w,h);
          movie.frames.push(shot);
        } catch {
          if (!movie.auto) game.stopRecording(false);
          writing = null; return;
        }
      }
      if (age + .001 < RECORD_TIME) return;
      writing = null;
      const good = movie.frames.length >= 6;
      if (!movie.auto) game.stopRecording(good);
      if (!good) return;
      clips.set(movie.id,movie.frames);
      // Keep the pending draft and at most four other recent reels in memory.
      if (clips.size > 5) {
        const draft = game.view().draft?.id;
        for (const key of clips.keys()) if (key !== draft) {clips.delete(key);break;}
      }
      nextHud = -1;
    }
    function frame(value) {
      if (closed) return;
      game.frame(value);
      if (!ready && value?.player) {ready = true; top.disabled = false;}
      recordFrame();
      if (game.time() >= nextHud) {
        const line = game.radio()?.line || "";
        if (lastSoundLine !== line) syncAudio();
        paintRoad();nextHud = game.time() + .16;
      }
    }
    listen(dialog,"click",action);
    listen(dialog,"close",() => {
      stopMovie(); if (closed) return;
      dismiss = false; options.afterPanelClose?.(dialog); syncAudio(true); paintRoad();
    });
    listen(top,"click",() => open());
    listen(win,"keydown",e => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing || e.target?.matches?.("input,select,textarea,[contenteditable=true]")) return;
      if (!dialog.open && (!ready || options.canOpen && !options.canOpen())) return;
      if (e.code !== "KeyB" && e.code !== "BracketLeft" && e.code !== "BracketRight") return;
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      if (e.code === "KeyB") { if (dialog.open) close(); else open(); return; }
      const i = game.radio()?.index ?? (e.code === "BracketLeft" ? 0 : -1);
      tune((i + (e.code === "BracketLeft" ? 3 : 1)) % 4);
    },true);
    listen(doc,"visibilitychange",() => syncAudio());
    listen(win,"pagehide",() => remember(game.save()));
    return {
      frame, open, close, isOpen:() => dialog.open, soupOrder:game.soupOrder, syncAudio, reset:() => {game.resetTrip();writing=null;}, markers:game.markers, famous:game.famous, cash:game.cash, report:game.report, buyMart:game.buyMart,
      dispose() {
        if (closed) return;
        closed = true; remember(game.save()); controller.abort(); stopMovie(); antenna.dispose();
        if (dialog.open) dialog.close();
        options.markers?.([]); dialog.remove(); top.remove(); hud.remove();lens.remove();
        clips.clear(); writing = null;
      }
    };
  }
  return Object.freeze({create, mount, SAVE_KEY, RECORD_TIME, FRAME_COUNT});
});
