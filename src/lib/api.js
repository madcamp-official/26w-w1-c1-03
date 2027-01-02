import { noseOf } from "./noses.mjs";
import { db } from "./db";
import { mix } from "./mix.mjs";
import { predict, forecastWeather, siteOptions } from "./melt.mjs";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { illustrate, marker, thumbnail, clearFiles } from "./illustrate.mjs";
import { normalize } from "./snowmoji.mjs";
import { readSnowman, readSandcastle, matchVisit } from "./gemini.mjs";
import { readTide, predictSand, rainAhead } from "./tide.mjs";
import { skies } from "./sky.mjs";
import { randomSnowmanName, randomSandcastleName } from "./names.mjs";
const env = process.env,
  prod = env.NODE_ENV === "production",
  base = env.BASE_URL || "http://localhost:3000";
const key = env.KAKAO_REST_API_KEY,
  redirect = base + "/api/auth/kakao/callback",
  // .env에 키를 넣으면 개발 서버를 다시 켜지 않아도 반영됩니다.
  ai = () => !!env.GEMINI_API_KEY;
const json = (data) =>
  NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
const opts = { httpOnly: true, sameSite: "lax", secure: prod, path: "/" };
const q = async (sql, ...args) => (await db.query(sql, args)).rows;
const one = async (...args) => (await q(...args))[0];
function check(ok, msg = "입력값을 확인하세요", status = 400) {
  if (!ok) throw Object.assign(Error(msg), { status });
}
const clean = (x, n) =>
  String(x ?? "")
    .trim()
    .slice(0, n);
const status = (x) =>
  ({ "생존 중": "alive", "녹는 중": "melting", 사라짐: "gone" })[x];
function distanceKm(lat1, lng1, lat2, lng2) {
  const rad = (d) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}
const popularityOrder = "popularity desc, visits desc, id desc";
const select = `select f.*, hearts + 3 * visits as popularity from (select f.*,(select (extract(epoch from gone_at)*1000)::bigint from snowmen where id=f.id) gone_at,(select traits from photos where snowman_id=f.id and status_log_id is null order by id desc limit 1) traits,(select diameter_cm from snowmen where id=f.id) diameter,(select site from snowmen where id=f.id) site,(select (extract(epoch from predicted_gone_at)*1000)::bigint from survival_predictions where snowman_id=f.id order by id desc limit 1) predicted_gone,(select count(*)::int from visits where snowman_id=f.id) visits,exists(select from visits where snowman_id=f.id and user_id=$1) visited,(select (extract(epoch from created_at)*1000)::bigint from visits where snowman_id=f.id and user_id=$1) visited_at,user_id=$1 mine,exists(select from likes where snowman_id=f.id and user_id=$1) liked from (select feed.*,extra.season,extra.shore from feed join (select id as post,season,shore from snowmen) extra on extra.post=feed.id) f) f`;
// 주소에 season=summer가 있을 때만 모래성이고, 나머지는 모두 눈사람입니다.
const seasonOf = (x) => (x?.season === "summer" ? "summer" : "winter");
const FACES = ["hello", "joy", "love", "blank", "sulk", "shock"];
function shoreOptions(b) {
  check(
    [0, 1, 2].includes(b?.wet),
    "모래성 옆 모래가 얼마나 젖었는지 골라 주세요.",
  );
  return {
    wet: b.wet,
    face: FACES.includes(b.face) ? b.face : "hello",
    nose: noseOf(b.nose),
  };
}
// 녹은 지 3일 이내이거나 아직 사라지지 않은 눈사람 조건
const freshSql = `(f.status<>'사라짐' or coalesce((select gone_at from snowmen where id=f.id), to_timestamp(f.observed/1000.0)) >= now() - interval '3 days')`;
async function isOffSeason(season = "winter") {
  const month = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Seoul",
      month: "numeric",
    }).format(new Date()),
  );
  const inSeason =
    season === "summer" ? month >= 5 && month <= 9 : month >= 11 || month <= 3;
  const active = await one(
    "select exists(select 1 from feed f where (select season from snowmen where id=f.id)=$1 and " +
      freshSql +
      ") ok",
    season,
  );
  return !inSeason || !active?.ok;
}
function publicRow(row) {
  delete row.user_id;
  return row;
}
async function login(id, name) {
  const u = await one(
    "insert into users(kakao_id,nickname) values($1,$2) on conflict(kakao_id) do update set nickname=$2 returning id",
    id,
    name,
  );
  const token = randomUUID();
  await q("delete from sessions where expires<now()");
  await q("insert into sessions(token,user_id) values($1,$2)", token, u.id);
  const r = NextResponse.redirect(base, 303);
  r.cookies.set("sid", token, { ...opts, maxAge: 604800 });
  r.cookies.delete("state");
  return r;
}
async function auth(req, path, params) {
  check(key, "카카오 키가 필요합니다");
  if (path === "auth/kakao") {
    const state = randomUUID();
    const r = NextResponse.redirect(
      "https://kauth.kakao.com/oauth/authorize?" +
        new URLSearchParams({
          client_id: key,
          redirect_uri: redirect,
          response_type: "code",
          state,
        }),
    );
    r.cookies.set("state", state, { ...opts, maxAge: 600 });
    return r;
  }
  check(
    params.code &&
      params.state &&
      params.state === req.cookies.get("state")?.value,
    "로그인을 다시 시작하세요",
  );
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: key,
    redirect_uri: redirect,
    code: params.code,
  });
  if (env.KAKAO_CLIENT_SECRET)
    body.set("client_secret", env.KAKAO_CLIENT_SECRET);
  const token = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    body,
  }).then((r) => r.json());
  check(token.access_token, "카카오 키와 리다이렉트 주소를 확인하세요");
  const user = await fetch("https://kapi.kakao.com/v2/user/me", {
    headers: { Authorization: "Bearer " + token.access_token },
  }).then((r) => r.json());
  check(user.id, "로그인 실패");
  return login(String(user.id), user.properties?.nickname || "눈꽃 친구");
}
async function photo(data) {
  check(
    typeof data === "string" &&
      /^data:image\/(jpeg|png|webp);base64,/.test(data),
    "사진 형식 오류",
  );
  const img = sharp(Buffer.from(data.split(",")[1], "base64"), {
    limitInputPixels: 40000000,
  });
  check(["jpeg", "png", "webp"].includes((await img.metadata()).format));
  return img
    .rotate()
    .resize(1280, 1280, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 84 })
    .toBuffer();
}
const filename = (url) => {
  if (/^\/samples\/[a-z0-9-]+\.jpg$/.test(url)) return "public" + url;
  check(/^\/api\/photo\/[a-f0-9-]{36}$/.test(url));
  return ".uploads/" + url.slice(-36) + ".jpg";
};
const verifiedSnowmen = (globalThis.snowlogVerified ??= new Map());
const photoKey = (uid, bytes, season) =>
  uid + ":" + season + ":" + createHash("sha256").update(bytes).digest("hex");
function markVerified(uid, bytes, season) {
  if (verifiedSnowmen.size >= 256)
    verifiedSnowmen.delete(verifiedSnowmen.keys().next().value);
  verifiedSnowmen.set(photoKey(uid, bytes, season), Date.now());
}
function isVerified(uid, bytes, season) {
  const ts = verifiedSnowmen.get(photoKey(uid, bytes, season));
  return Boolean(ts && Date.now() - ts < 3600000);
}
function consumeAnalysis(countLimit = true) {
  if (day !== new Date().toDateString()) {
    day = new Date().toDateString();
    count = 0;
  }
  if (countLimit)
    check(
      ai() && count < Number(env.AI_DAILY_LIMIT || 10),
      "분석 한도 또는 설정을 확인하세요",
    );
  count++;
}
async function verifySnowman(uid, bytes, countLimit = true, season = "winter") {
  const [read, subject] =
    season === "summer" ? [readSandcastle, "모래성"] : [readSnowman, "눈사람"];
  consumeAnalysis(countLimit);
  const found = await read(bytes.toString("base64"), {
    key: env.GEMINI_API_KEY,
    model: env.GEMINI_MODEL || "gemini-3.8-flash",
  }).catch((e) => {
    console.error("사진 분석 실패:", e.message);
    check(
      false,
      `AI가 ${subject} 사진인지 확인하지 못했어요. 잠시 후 다시 시도해 주세요.`,
      502,
    );
  });
  check(
    found,
    `${subject} 사진이 아니에요. ${subject}이 잘 보이는 사진만 올릴 수 있어요.`,
    422,
  );
  markVerified(uid, bytes, season);
  return found;
}
async function mutate(id, uid, b, action) {
  // 올린 뒤에는 계절을 바꿀 수 없습니다.
  const season = seasonOf(
    id ? await one("select season from snowmen where id=$1", id) : b,
  );
  const photoBytes =
    action !== "delete" && b.photo ? await photo(b.photo) : null;
  const stForCheck = action === "history" ? status(b.status) : null;
  if (
    photoBytes &&
    (action !== "history" || stForCheck !== "gone") &&
    ai() &&
    !isVerified(uid, photoBytes, season)
  ) {
    await verifySnowman(uid, photoBytes, true, season);
  }
  const c = await db.connect();
  let fresh,
    removed = [];
  try {
    await c.query("BEGIN");
    const run = async (sql, ...args) => (await c.query(sql, args)).rows;
    const old =
      id &&
      (
        await run(
          action === "history"
            ? "select * from snowmen where id=$1 for update"
            : "select * from snowmen where user_id=$1 and id=$2 for update",
          ...(action === "history" ? [id] : [uid, id]),
        )
      )[0];
    check(
      !id || old,
      action === "history"
        ? "존재하지 않는 눈사람입니다"
        : "작성자만 변경할 수 있습니다",
      action === "history" ? 404 : 403,
    );
    if (action === "history" && old && old.user_id !== uid) {
      check(
        photoBytes,
        "다른 사람의 눈사람 상태를 제보하려면 현장 사진이 필요해요.",
        400,
      );
    }
    let log = null;
    if (action === "delete") {
      removed = await run(
        "select image_url from photos where snowman_id=$1",
        id,
      );
      await run("delete from snowmen where id=$1", id);
    } else {
      const st = status(b.status);
      check(st);
      if (action === "history") {
        await run(
          "update snowmen set status=$1,gone_at=case when $1='gone' then coalesce(gone_at,now()) end,updated_at=now() where id=$2",
          st,
          id,
        );
        log = (
          await run(
            "insert into status_logs(snowman_id,user_id,status,note) values($1,$2,$3,$4) returning id",
            id,
            uid,
            st,
            clean(b.estimate, 50),
          )
        )[0].id;
      } else {
        const insta = clean(b.instagram, 160) || null;
        check(
          !insta ||
            /^https:\/\/(www\.)?instagram\.com\/(p|reel)\/[\w-]+\/?$/.test(
              insta,
            ),
          "인스타그램 링크를 확인하세요",
        );
        check(
          (old && old.source !== "instagram") || b.photo || insta,
          "사진 또는 링크가 필요합니다",
        );
        const name =
          clean(b.name, 35) ||
          (season === "summer" ? randomSandcastleName() : randomSnowmanName());
        check(
          clean(b.area, 60) &&
            b.lat >= 32 &&
            b.lat <= 40 &&
            b.lng >= 124 &&
            b.lng <= 132.5 &&
            b.taken > 0 &&
            b.taken <= Date.now() + 60000 &&
            Number.isInteger(+b.size) &&
            b.size >= 1 &&
            b.size <= 500 &&
            (!b.diameter ||
              (Number.isInteger(+b.diameter) &&
                +b.diameter >= 1 &&
                +b.diameter <= 500)) &&
            b.sun >= 0.2 &&
            b.sun <= 1,
        );
        const exact = b.visibility === "exact",
          round = (x) => (exact ? +x : Math.round(x * 100) / 100);
        const [sido, sigungu] = clean(b.area, 60).split(/\s+/);
        const fields =
          "user_id,name,description,is_maker,source,instagram_url,latitude,longitude,location_source,location_visibility,address,sido,sigungu,height_cm,snow_hardness,status,made_at,sun,shape,gone_at,diameter_cm,site,season,shore";
        const args = [
          uid,
          name,
          clean(b.intro, 500),
          b.maker !== "found",
          insta ? "instagram" : b.source === "camera" ? "camera" : "upload",
          insta,
          round(b.lat),
          round(b.lng),
          b.gps ? "gps" : "manual",
          exact ? "exact" : "approximate",
          exact ? clean(b.area, 60) : [sido, sigungu].filter(Boolean).join(" "),
          sido,
          sigungu,
          +b.size,
          +b.density > 1 ? "hard" : +b.density < 1 ? "soft" : "normal",
          st,
          new Date(+b.taken),
          +b.sun,
          clean(b.shape, 15),
          st === "gone" ? old?.gone_at || new Date() : null,
          b.diameter ? +b.diameter : null,
          JSON.stringify(siteOptions(b.site)),
          season,
          JSON.stringify(season === "summer" ? shoreOptions(b.shore) : {}),
        ];
        const vals = args.map((_, i) => "$" + (i + 1)).join(",");
        if (id) {
          await run(
            "update snowmen set (" +
              fields +
              ")=(" +
              vals +
              "), updated_at=now() where id=$25",
            ...args,
            id,
          );
          if (st !== old.status)
            await run(
              "insert into status_logs(snowman_id,user_id,status) values($1,$2,$3)",
              id,
              uid,
              st,
            );
        } else
          id = (
            await run(
              "insert into snowmen(" +
                fields +
                ") values(" +
                vals +
                ") returning id",
              ...args,
            )
          )[0].id;
      }
      // 캐릭터는 대표 사진에만 붙습니다.
      const traits =
        !log && season === "winter" && b.traits && typeof b.traits === "object"
          ? JSON.stringify(normalize(b.traits))
          : null;
      if (traits && !b.photo)
        await run(
          "update photos set traits=$1 where snowman_id=$2 and status_log_id is null",
          traits,
          id,
        );
      if (photoBytes) {
        const bytes = photoBytes;
        fresh = "/api/photo/" + randomUUID();
        await mkdir(".uploads", { recursive: true });
        await writeFile(filename(fresh), bytes);
        if (!log)
          removed = await run(
            "delete from photos where snowman_id=$1 and status_log_id is null returning image_url",
            id,
          );
        const pic = (
          await run(
            "insert into photos(snowman_id,status_log_id,image_url,traits) values($1,$2,$3,$4) returning id",
            id,
            log,
            fresh,
            traits,
          )
        )[0];
        if (b.analysis && !log)
          await run(
            "insert into ai_analyses(snowman_id,photo_id,height_cm,shape,sun_exposure,detected_status,raw_response) values($1,$2,$3,$4,$5,$6,$7)",
            id,
            pic.id,
            +b.analysis.size,
            clean(b.analysis.shape, 15),
            season === "summer" ? null : b.analysis.sun == 1 ? "high" : "low",
            status(b.analysis.status),
            JSON.stringify(b.analysis),
          );
      }
    }
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK");
    if (fresh) await clearFiles(filename(fresh)).catch(() => {});
    throw e;
  } finally {
    c.release();
  }
  await Promise.allSettled(
    removed
      .filter((x) => x.image_url.startsWith("/api/photo/"))
      .map(async (x) => clearFiles(filename(x.image_url))),
  );
  return json({ id });
}
let day,
  count = 0;
async function list(params, uid) {
  const {
    bounds,
    sort,
    area = "",
    offset = 0,
    filter,
    period = "now",
  } = params;
  const season = seasonOf(params);
  const isHallOfFame =
    sort === "popular" && (period === "all" || /^\d{4}$/.test(period));
  const personal =
    filter === "mine" ||
    filter === "liked" ||
    filter === "visited" ||
    filter === "archive";
  const offSeason =
    personal || bounds || isHallOfFame ? true : await isOffSeason(season);
  const hideExpired = !personal && !bounds && !isHallOfFame && !offSeason;
  const args = [uid, sort === "popular" ? "%" : "%" + area.slice(0, 50) + "%"];
  let sql = select + ` where f.season='${season}' and area ilike $2`;
  if (bounds) {
    const box = bounds.split(",").map(Number);
    check(box.length === 4 && box.every(Number.isFinite));
    sql += " and lat between $3 and $4 and lng between $5 and $6 and status<>'사라짐'";
    args.push(...box);
  }
  if (filter === "mine") sql += " and f.user_id=$1";
  if (filter === "liked")
    sql +=
      " and exists(select from likes where snowman_id=f.id and user_id=$1)";
  if (filter === "visited") {
    if (/^\d{4}$/.test(period)) {
      args.push(+period);
      sql += ` and exists(select from visits v where v.snowman_id=f.id and v.user_id=$1 and extract(year from (v.created_at at time zone 'Asia/Seoul'))=$${args.length})`;
    } else {
      sql +=
        " and exists(select from visits where snowman_id=f.id and user_id=$1)";
    }
  }
  if (filter === "archive") sql += " and status='사라짐'";
  if (/^\d{4}$/.test(period) && sort === "popular") {
    args.push(+period);
    sql += ` and extract(year from (to_timestamp(f.taken/1000.0) at time zone 'Asia/Seoul'))=$${args.length}`;
  }
  if (hideExpired) sql += " and " + freshSql;
  if (sort === "urgent" && !bounds && filter !== "archive")
    sql += " and status<>'사라짐'";
  check(Number.isSafeInteger(+offset) && +offset >= 0);
  if (sort === "mix" && !bounds && filter !== "archive") {
    const located = params.lat != null && params.lng != null;
    const lat = Number(params.lat),
      lng = Number(params.lng);
    check(!located || (Math.abs(lat) <= 90 && Math.abs(lng) <= 180));
    const km = located
      ? `12742*asin(sqrt(least(1,
      power(sin(radians(lat-$3::float8)/2),2)+
      cos(radians(lat))*cos(radians($3::float8))*power(sin(radians(lng-$4::float8)/2),2)
    )))`
      : "null::float8";
    if (located) args.push(lat, lng);
    const mixFilter =
      ` where f.season='${season}'` + (hideExpired ? " and " + freshSql : "");
    const limit = Math.ceil((Number(offset) + 24) / 3) * 3;
    const ranked = await q(
      `with distances as (
      select candidates.*,area ilike $2 as eligible, ${km} km from (${select}${mixFilter}) candidates
    ), ranked as (
      select distances.*,row_number() over(order by eligible desc,km,id desc) local_rank,
      row_number() over(order by ${popularityOrder}) pop_rank from distances
    ) select * from ranked where local_rank<=${limit} or pop_rank<=${limit}`,
      ...args,
    );
    return json(
      mix(ranked, located, +offset, 24, Number(params.seed)).map((row) => {
        delete row.eligible;
        delete row.local_rank;
        delete row.pop_rank;
        return publicRow(row);
      }),
    );
  }
  // Keep a single shuffle across pages until the visitor reopens the gallery.
  if (filter === "archive")
    args.push((params.seed || randomUUID()).slice(0, 64));
  const orderSql =
    filter === "archive"
      ? "md5(f.id::text || ':' || $" + args.length + "::text), f.id"
      : filter === "visited"
        ? "(select created_at from visits where snowman_id=f.id and user_id=$1) desc, f.id desc"
        : sort === "popular"
          ? popularityOrder
          : sort === "urgent"
            ? "(select predicted_gone_at from survival_predictions where snowman_id=f.id order by id desc limit 1) asc nulls last, case when status='녹는 중' then 0 else 1 end, f.id desc"
            : "f.id desc";
  const rows = await q(
    sql +
      " order by " +
      orderSql +
      " limit " +
      (bounds ? 3000 : 24) +
      " offset " +
      Number(offset),
    ...args,
  );
  return json(rows.map(publicRow));
}
// 물때로 무너지는 시간을 내고, 저장된 글이면 순서를 정할 때 쓰도록 남깁니다.
async function sandForecast(p, id) {
  const tide = await readTide(+p.lat, +p.lng, +p.taken);
  const value = predictSand(p, tide);
  if (id && value.stamp && value.state !== "old")
    await q(
      `insert into survival_predictions(snowman_id,predicted_gone_at,model_version,weather_at)
        select $1,$2,'sand1',$3 where not exists(select from survival_predictions where snowman_id=$1 and weather_at=$3 and predicted_gone_at is not distinct from $2::timestamptz)`,
      id,
      value.gone ? new Date(value.gone) : null,
      new Date(value.stamp),
    ).catch(() => {});
  return value;
}
async function withRain(p, value) {
  const w = await forecastWeather(
    q,
    +p.lat,
    +p.lng,
    Date.now() - 3600000,
  ).catch(() => null);
  return { ...value, rain: rainAhead(w), weather: !!w };
}
async function getPost(id, uid) {
  const p = await one(select + " where f.id=$2", uid, id);
  check(p, "삭제된 게시물입니다", 404);
  p.comments = await q(
    "select c.id,content body,nickname from comments c join users u on u.id=c.user_id where snowman_id=$1 order by c.id",
    id,
  );
  p.visitors = await q(
    "select u.nickname,(extract(epoch from v.created_at)*1000)::bigint visited_at from visits v join users u on u.id=v.user_id where v.snowman_id=$1 order by v.created_at desc limit 20",
    id,
  );
  p.history = await q(
    `select l.id,case l.status when 'alive' then '생존 중' when 'melting' then '녹는 중' else '사라짐' end status,(extract(epoch from l.observed_at)*1000)::bigint created,l.note estimate,coalesce(u.nickname,'방문자') nickname,exists(select from photos where status_log_id=l.id) image from status_logs l left join users u on u.id=l.user_id where l.snowman_id=$1 order by l.id desc`,
    id,
  );
  return json(publicRow(p));
}
export async function handle(req) {
  try {
    const path = req.nextUrl.pathname.slice(5),
      params = Object.fromEntries(req.nextUrl.searchParams);
    const [kind, id, action, subId] = path.split("/"),
      method = req.method;
    const token = req.cookies.get("sid")?.value;
    const user =
      token &&
      (await one(
        "select kakao_id,nickname,user_id from sessions join users on user_id=id where token::text=$1 and expires>now()",
        token,
      ));
    const uid = user?.user_id || null;
    if (method === "GET") {
      if (path === "me") {
        const season = seasonOf(params);
        const currentYear = Number(
          new Intl.DateTimeFormat("en-US", {
            timeZone: "Asia/Seoul",
            year: "numeric",
          }).format(new Date()),
        );
        const yearRows = await q(
          "select distinct extract(year from (made_at at time zone 'Asia/Seoul'))::int y from snowmen where season=$1 order by y desc",
          season,
        );
        const years = Array.from(
          new Set([currentYear, ...yearRows.map((r) => r.y).filter(Boolean)]),
        ).sort((a, b) => b - a);
        let myStats = null;
        if (uid) {
          const statsRow = await one(
            `select
              (select count(*)::int from snowmen where user_id=$1 and season=$2) mine,
              (select count(*)::int from visits v join snowmen s on s.id=v.snowman_id where v.user_id=$1 and s.season=$2) visited,
              (select count(*)::int from likes l join snowmen s on s.id=l.snowman_id where l.user_id=$1 and s.season=$2) liked`,
            uid,
            season,
          );
          const vYears = await q(
            "select distinct extract(year from (v.created_at at time zone 'Asia/Seoul'))::int y from visits v join snowmen s on s.id=v.snowman_id where v.user_id=$1 and s.season=$2 order by y desc",
            uid,
            season,
          );
          myStats = {
            mine: statsRow?.mine ?? 0,
            visited: statsRow?.visited ?? 0,
            liked: statsRow?.liked ?? 0,
            visitYears: Array.from(
              new Set([currentYear, ...vYears.map((r) => r.y).filter(Boolean)]),
            ).sort((a, b) => b - a),
          };
        }
        return json({
          name: user?.nickname,
          guest: Boolean(user?.kakao_id?.startsWith("guest-")),
          demo: !prod,
          kakao: !!key,
          map: env.NEXT_PUBLIC_KAKAO_JS_KEY,
          ai: ai(),
          offSeason: await isOffSeason(season),
          years,
          myStats,
        });
      }
      if (kind === "auth") return auth(req, path, params).catch(failure);
      if (path === "area") {
        check(key && uid);
        const search = new URLSearchParams({
          x: Number(params.lng),
          y: Number(params.lat),
        });
        const r = await fetch(
          "https://dapi.kakao.com/v2/local/geo/coord2regioncode.json?" + search,
          { headers: { Authorization: "KakaoAK " + key } },
        );
        return json((await r.json()).documents?.[0]?.address_name || "");
      }
      if (path === "posts") return await list(params, uid);
      if (kind === "posts") return await getPost(id, uid);
      if (kind === "board") {
        if (!id) {
          const cat = ["notice", "qna", "complaint"].includes(params.category)
            ? params.category
            : null;
          const search = clean(params.q, 60);
          const rows = await q(
            `select bp.id, bp.category, bp.title, bp.content, bp.pinned, bp.resolved,
                    (extract(epoch from bp.created_at)*1000)::bigint created,
                    coalesce(u.nickname, '작성자') author,
                    (bp.user_id is not null and bp.user_id = $1) mine,
                    (select count(*)::int from board_replies br where br.post_id = bp.id) replies
             from board_posts bp
             left join users u on u.id = bp.user_id
             where ($2::text is null or bp.category = $2)
               and ($3::text = '' or bp.title ilike '%' || $3 || '%' or bp.content ilike '%' || $3 || '%')
             order by bp.pinned desc, bp.id desc
             limit 60`,
            uid,
            cat,
            search,
          );
          return json(rows);
        }
        check(/^\d{1,15}$/.test(id), "게시글 번호가 올바르지 않습니다");
        const post = await one(
          `select bp.id, bp.category, bp.title, bp.content, bp.pinned, bp.resolved,
                  (extract(epoch from bp.created_at)*1000)::bigint created,
                  coalesce(u.nickname, '작성자') author,
                  (bp.user_id is not null and bp.user_id = $1) mine
           from board_posts bp
           left join users u on u.id = bp.user_id
           where bp.id = $2`,
          uid,
          id,
        );
        check(post, "삭제되었거나 존재하지 않는 게시글입니다", 404);
        post.replies = await q(
          `select br.id, br.content,
                  (extract(epoch from br.created_at)*1000)::bigint created,
                  coalesce(u.nickname, '작성자') author,
                  (br.user_id is not null and br.user_id = $1) mine
           from board_replies br
           left join users u on u.id = br.user_id
           where br.post_id = $2
           order by br.id asc`,
          uid,
          id,
        );
        return json(post);
      }
      if (kind === "photo") {
        if (id === "share") {
          check(/^[a-z0-9]{6,20}$/.test(action));
          const s = await one(
            "select sh.image_url, s.season from shares sh join snowmen s on s.id=sh.snowman_id where sh.code=$1",
            action,
          );
          check(s, "공유 이미지 없음", 404);
          const prefix = s.season === "summer" ? "sandlog" : "snowlog";
          const headers = {
            "Content-Type": "image/jpeg",
            "Cache-Control": "public, max-age=31536000, immutable",
          };
          if (params.download === "1") {
            headers["Content-Disposition"] =
              `attachment; filename="${prefix}-${action}.jpg"`;
          }
          return new Response(await readFile(filename(s.image_url)), {
            headers,
          });
        }
        const p = await one(
          "select image_url from photos where " +
            (id === "history"
              ? "status_log_id=$1"
              : "snowman_id=$1 and status_log_id is null") +
            " order by id desc limit 1",
          action,
        );
        check(p, "사진 없음", 404);
        const cacheControl =
          params.v || id === "history" || p.image_url.startsWith("/samples/")
            ? "public, max-age=86400, stale-while-revalidate=604800"
            : "public, max-age=300, stale-while-revalidate=3600";
        if (id === "art" || id === "pin") {
          const file = filename(p.image_url);
          const body = p.image_url.startsWith("/samples/")
            ? await (async () => {
                const art = await illustrate(await readFile(file));
                return id === "pin" ? marker(art) : art;
              })()
            : await thumbnail(file, id);
          return new Response(body, {
            headers: {
              "Content-Type": id === "art" ? "image/jpeg" : "image/png",
              "Cache-Control": cacheControl,
            },
          });
        }
        return new Response(await readFile(filename(p.image_url)), {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": cacheControl,
          },
        });
      }
      if (path === "sky") {
        const ids = String(params.ids ?? "").split(",");
        check(ids.length <= 100 && ids.every((v) => /^\d{1,15}$/.test(v)));
        const found = await q(
          "select id,lat,lng from feed where id=any($1::bigint[]) and status<>'사라짐'",
          ids,
        );
        const now = await skies(found);
        return json(Object.fromEntries(found.map((p, i) => [p.id, now[i]])));
      }
      if (path === "countdown") {
        const ids = String(params.ids ?? "")
          .split(",")
          .filter(Boolean);
        check(ids.length <= 48 && ids.every((v) => /^\d{1,15}$/.test(v)));
        if (!ids.length) return json({});
        const found = await q(
          select + " where f.id=any($2::bigint[]) and f.status<>'사라짐'",
          uid,
          ids,
        );
        const entries = await Promise.all(
          found.map(async (p) => {
            try {
              if (p.season === "summer") {
                const v = await sandForecast(p, p.id);
                return [
                  p.id,
                  {
                    state: v.state,
                    gone: v.gone ?? null,
                    until: v.until ?? null,
                    a: v.a ?? null,
                    b: v.b ?? null,
                    kind: v.kind ?? null,
                  },
                ];
              }
              const w = await forecastWeather(
                q,
                p.lat,
                p.lng,
                Math.min(+p.taken, +p.observed),
              );
              const value = predict(p, w);
              if (w && !w.stale && value.next) {
                await q(
                  `insert into survival_predictions(snowman_id,predicted_gone_at,model_version,weather_at)
        select $1,$2,'v2',$3 where not exists(select from survival_predictions where snowman_id=$1 and weather_at=$3 and predicted_gone_at is not distinct from $2::timestamptz)`,
                  p.id,
                  value.gone ? new Date(value.gone) : null,
                  new Date(w.stamp),
                ).catch(() => {});
              }
              return [
                p.id,
                {
                  state: value.state,
                  gone: value.gone ?? null,
                  until: value.until ?? null,
                },
              ];
            } catch {
              return [p.id, { state: "offline", gone: null }];
            }
          }),
        );
        return json(Object.fromEntries(entries));
      }
      if (kind === "forecast") {
        const p = await one(select + " where f.id=$2", uid, id);
        check(p, "게시물 없음", 404);
        if (p.status === "사라짐") return json({ state: "gone" });
        if (p.season === "summer")
          return json(await withRain(p, await sandForecast(p, id)));
        const w = await forecastWeather(
          q,
          p.lat,
          p.lng,
          Math.min(+p.taken, +p.observed),
        );
        const value = predict(p, w);
        if (w && !w.stale && value.next) {
          await q(
            `insert into survival_predictions(snowman_id,predicted_gone_at,model_version,weather_at)
        select $1,$2,'v2', $3 where not exists(select from survival_predictions where snowman_id=$1 and weather_at=$3 and predicted_gone_at is not distinct from $2::timestamptz)`,
            id,
            value.gone ? new Date(value.gone) : null,
            new Date(w.stamp),
          );
        }
        return json(value);
      }
    } else {
      check(req.headers.get("origin") === base, "BASE_URL을 확인하세요", 403);
      if (method === "POST" && path === "demo" && !prod)
        return await login(
          "demo-" + randomUUID(),
          "눈꽃" + Math.floor(Math.random() * 9999),
        );
      if (method === "POST" && path === "guest") {
        let rawName = "",
          rawSeason = "winter";
        const ct = req.headers.get("content-type") || "";
        try {
          if (ct.includes("application/json")) {
            const b = await req.json();
            rawName = b?.nickname ?? "";
            rawSeason = b?.season ?? "winter";
          } else if (ct.includes("form")) {
            const fd = await req.formData();
            rawName = fd.get("nickname") ?? "";
            rawSeason = fd.get("season") ?? "winter";
          }
        } catch {
          // 빈 요청이면 기본 게스트 닉네임 생성
        }
        const prefix = rawSeason === "summer" ? "파도손님" : "눈꽃손님";
        const nick =
          clean(rawName, 20) ||
          `${prefix}${1000 + Math.floor(Math.random() * 9000)}`;
        return await login("guest-" + randomUUID(), nick);
      }
      if (method === "POST" && path === "shares") {
        check(
          Number(req.headers.get("content-length")) < 9000000,
          "파일이 너무 큽니다",
        );
        const b = await req.json();
        const postId = Number(b.postId);
        check(Number.isSafeInteger(postId) && postId > 0);
        const exists = await one("select id from snowmen where id=$1", postId);
        check(exists, "존재하지 않는 게시물입니다", 404);
        const bytes = await photo(b.image);
        const fileId = randomUUID();
        const imageUrl = "/api/photo/" + fileId;
        await mkdir(".uploads", { recursive: true });
        await writeFile(".uploads/" + fileId + ".jpg", bytes);
        const code = randomBytes(8)
          .toString("base64url")
          .replace(/[^a-zA-Z0-9]/g, "")
          .toLowerCase()
          .slice(0, 10);
        await q(
          "insert into shares(code,snowman_id,image_url,memo) values($1,$2,$3,$4)",
          code,
          postId,
          imageUrl,
          clean(b.memo, 100),
        );
        return json({
          code,
          url: base + "/share/" + code,
          imageUrl: base + "/api/photo/share/" + code,
        });
      }
      check(uid, "로그인해 주세요", 401);
      if (path === "logout") {
        await q("delete from sessions where token=$1", token);
        const r = json(true);
        r.cookies.delete("sid");
        return r;
      }
      check(
        Number(req.headers.get("content-length")) < 9000000,
        "파일이 너무 큽니다",
      );
      const b = await req.json();
      if (path === "preview" && method === "POST" && b.season === "summer") {
        check(
          b.lat >= 32 &&
            b.lat <= 40 &&
            b.lng >= 124 &&
            b.lng <= 132.5 &&
            b.taken > 0 &&
            b.taken <= Date.now() + 60000,
        );
        const p = {
          lat: +b.lat,
          lng: +b.lng,
          taken: +b.taken,
          observed: +b.taken,
          status: b.status,
          shore: shoreOptions(b.shore),
        };
        return json(await withRain(p, await sandForecast(p)));
      }
      if (path === "preview" && method === "POST") {
        check(
          b.lat >= 32 &&
            b.lat <= 40 &&
            b.lng >= 124 &&
            b.lng <= 132.5 &&
            b.taken > 0 &&
            b.taken <= Date.now() + 60000 &&
            b.size > 0 &&
            b.size <= 500 &&
            b.sun >= 0.2 &&
            b.sun <= 1,
        );
        const w = await forecastWeather(q, +b.lat, +b.lng, +b.taken);
        return json(
          predict({ ...b, created: Date.now(), observed: b.taken }, w),
        );
      }
      if (path === "analyze") return await analyze(b, uid);
      if (kind === "board") {
        const b = method === "DELETE" ? {} : await req.json();
        const validCat = (c) => ["notice", "qna", "complaint"].includes(c);
        if (method === "POST" && !id) {
          check(validCat(b.category), "게시판 분류를 선택해 주세요.");
          const title = clean(b.title, 120);
          const content = clean(b.content, 2000);
          check(title, "제목을 입력해 주세요.");
          check(content, "내용을 입력해 주세요.");
          const row = await one(
            "insert into board_posts(user_id,category,title,content) values($1,$2,$3,$4) returning id",
            uid,
            b.category,
            title,
            content,
          );
          return json({ id: row.id });
        }
        check(/^\d{1,15}$/.test(id || ""), "게시글 번호가 올바르지 않습니다");
        if (action === "reply") {
          if (method === "POST") {
            const exists = await one(
              "select id from board_posts where id=$1",
              id,
            );
            check(exists, "게시글을 찾을 수 없습니다", 404);
            const content = clean(b.content, 1000);
            check(content, "답변 내용을 입력해 주세요.");
            const row = await one(
              "insert into board_replies(post_id,user_id,content) values($1,$2,$3) returning id",
              id,
              uid,
              content,
            );
            return json({ id: row.id });
          }
          if (method === "DELETE" && /^\d{1,15}$/.test(subId || "")) {
            const del = await one(
              "delete from board_replies where id=$1 and post_id=$2 and user_id=$3 returning id",
              subId,
              id,
              uid,
            );
            check(del, "작성자만 삭제할 수 있습니다", 403);
            return json(true);
          }
        }
        if (method === "PUT") {
          const old = await one(
            "select * from board_posts where id=$1 and user_id=$2",
            id,
            uid,
          );
          check(old, "작성자만 수정할 수 있습니다", 403);
          const nextCat =
            b.category !== undefined
              ? (check(validCat(b.category), "게시판 분류를 선택해 주세요."),
                b.category)
              : old.category;
          const nextTitle =
            b.title !== undefined
              ? (check(clean(b.title, 120), "제목을 입력해 주세요."),
                clean(b.title, 120))
              : old.title;
          const nextContent =
            b.content !== undefined
              ? (check(clean(b.content, 2000), "내용을 입력해 주세요."),
                clean(b.content, 2000))
              : old.content;
          const nextResolved =
            typeof b.resolved === "boolean" ? b.resolved : old.resolved;
          await q(
            "update board_posts set category=$1, title=$2, content=$3, resolved=$4, updated_at=now() where id=$5",
            nextCat,
            nextTitle,
            nextContent,
            nextResolved,
            id,
          );
          return json({ id: Number(id) });
        }
        if (method === "DELETE") {
          const del = await one(
            "delete from board_posts where id=$1 and user_id=$2 returning id",
            id,
            uid,
          );
          check(del, "작성자만 삭제할 수 있습니다", 403);
          return json(true);
        }
      }
      if (kind === "posts") {
        if (method === "POST" && !id) return await mutate(null, uid, b, "new");
        check(/^\d+$/.test(id));
        if (action === "visit")
          check(method === "POST", "POST 요청만 가능해요.", 405);
        if (method === "PUT" || method === "DELETE")
          return await mutate(id, uid, b, method === "PUT" ? "edit" : "delete");
        if (action === "history") return await mutate(id, uid, b, action);
        if (action === "like") {
          await q(
            b.liked
              ? "insert into likes(user_id,snowman_id) values($1,$2) on conflict do nothing"
              : "delete from likes where user_id=$1 and snowman_id=$2",
            uid,
            id,
          );
          return json(true);
        }
        if (action === "visit") {
          if (b.visited === false) {
            await q(
              "delete from visits where user_id=$1 and snowman_id=$2",
              uid,
              id,
            );
            return json({ ok: true, visited: false });
          }
          const target = await one(
            "select status,latitude lat,longitude lng,location_visibility visibility,updated_at::text version,season,exists(select from visits where snowman_id=$1 and user_id=$2) visited,(select image_url from photos where snowman_id=$1 and status_log_id is null order by id desc limit 1) original from snowmen where id=$1",
            id,
            uid,
          );
          check(target, "삭제된 게시물입니다", 404);
          check(
            target.status !== "gone",
            target.season === "summer"
              ? "파도가 데려간 모래성은 방문 인증이 끝났어요."
              : "이미 녹은 눈사람은 방문 인증이 끝났어요.",
            409,
          );
          if (target.visited) return json({ ok: true, visited: true });
          if (b.method === "gps") {
            const { lat, lng } = b;
            check(
              Number.isFinite(lat) &&
                Number.isFinite(lng) &&
                Math.abs(lat) <= 90 &&
                Math.abs(lng) <= 180,
              "현재 위치 정보를 확인하지 못했어요.",
            );
            const km = distanceKm(lat, lng, +target.lat, +target.lng);
            const limit = target.visibility === "exact" ? 0.3 : 1.5;
            check(
              km <= limit,
              `${target.season === "summer" ? "모래성" : "눈사람"}과 약 ${km < 1 ? Math.round(km * 1000) + "m" : km.toFixed(1) + "km"} 떨어져 있어요. ${limit < 1 ? Math.round(limit * 1000) + "m" : limit + "km"} 이내에서 다시 시도해 주세요.`,
              403,
            );
          } else if (b.method === "photo") {
            check(b.photo, "인증할 눈사람 사진을 선택해 주세요.");

            check(
              target.original?.startsWith("/api/photo/"),
              "등록 사진이 없어 GPS 인증만 가능해요.",
            );
            check(
              ai(),
              "사진 인증을 사용할 수 없어요. GPS로 인증해 주세요.",
              503,
            );
            check(b.consent === true, "사진 비교에 동의해 주세요.");
            const bytes = await photo(b.photo).catch(() =>
              check(false, "사진을 읽지 못했어요."),
            );
            const original = await readFile(filename(target.original)).catch(
              () =>
                check(
                  false,
                  "등록 사진을 읽지 못했어요. GPS로 인증해 주세요.",
                  409,
                ),
            );
            const pixels = (data) =>
              sharp(data)
                .resize(32, 32, { fit: "fill" })
                .greyscale()
                .raw()
                .toBuffer();
            const [a, c] = await Promise.all([pixels(original), pixels(bytes)]);
            check(
              a.reduce((sum, v, i) => sum + Math.abs(v - c[i]), 0) >
                2 * a.length,
              "등록 사진과 달라야 해요. 현장에서 새로 촬영해 주세요.",
              422,
            );
            consumeAnalysis();
            const match = await matchVisit(
              original.toString("base64"),
              bytes.toString("base64"),
              {
                key: env.GEMINI_API_KEY,
                model: env.GEMINI_MODEL || "gemini-3.8-flash",
                subject: target.season === "summer" ? "모래성" : "눈사람",
              },
            ).catch(() =>
              check(false, "사진 비교에 실패했어요. GPS로 인증해 주세요.", 502),
            );
            check(
              match,
              "같은 눈사람의 다른 사진인지 확인하기 어려워요. 주변도 함께 찍어 주세요.",
              422,
            );
          } else {
            check(
              false,
              "방문 도장은 GPS 위치 인증 또는 눈사람 사진 인증으로만 받을 수 있어요.",
            );
          }
          const result = await one(
            "with target as (select id from snowmen where id=$2 and status<>'gone' and updated_at=$3::timestamptz for share), stamp as (insert into visits(user_id,snowman_id) select $1,id from target on conflict do nothing) select id from target",
            uid,
            id,
            target.version,
          );
          check(result, "게시물이 변경됐어요. 다시 열어 주세요.", 409);
          return json({ ok: true, visited: true, method: b.method });
        }
        if (action === "comment") {
          check(clean(b.body, 300));
          await q(
            "insert into comments(user_id,snowman_id,content) values($1,$2,$3)",
            uid,
            id,
            clean(b.body, 300),
          );
          return json(true);
        }
      }
    }
    return failure({ status: 404, message: "경로 없음" });
  } catch (e) {
    return failure(e);
  }
}
function failure(e) {
  if (!e.status) console.error(e.message);
  return NextResponse.json(
    {
      error: e.status
        ? e.message
        : "처리할 수 없습니다. 입력과 DB 연결을 확인하세요.",
    },
    { status: e.status || 500 },
  );
}
async function analyze(b, uid) {
  const bytes = await photo(b.photo);
  const found = await verifySnowman(uid, bytes, true, seasonOf(b));
  return json(found);
}
