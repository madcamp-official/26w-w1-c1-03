import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import { db } from "../db.mjs";
import {
  ai,
  check,
  checkKeyRateLimit,
  clean,
  clearCookie,
  clearKeyRateLimit,
  clearRateLimit,
  DUMMY_PASSWORD_HASH,
  env,
  failure,
  filename,
  hashPassword,
  invalidateSeasonCache,
  isAdmin,
  isOffSeason,
  issueSessionJson,
  json,
  kakaoKey,
  kakaoRedirect,
  loginResponse,
  one,
  prod,
  q,
  redirect,
  seasonOf,
  seasonYears,
  serializeCookie,
  verifyPassword,
} from "../core.mjs";

async function mergeGuestIntoKakao(guestUid, kakaoId, nickname) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const existing = (
      await c.query("select id from users where kakao_id=$1 for update", [
        kakaoId,
      ])
    ).rows[0];
    if (!existing) {
      await c.query(
        "update users set kakao_id=$1, nickname=$2 where id=$3",
        [kakaoId, nickname, guestUid],
      );
    } else if (String(existing.id) !== String(guestUid)) {
      const targetId = existing.id;
      await c.query("update users set nickname=$1 where id=$2", [
        nickname,
        targetId,
      ]);
      await c.query("update snowmen set user_id=$1 where user_id=$2", [
        targetId,
        guestUid,
      ]);
      await c.query("update comments set user_id=$1 where user_id=$2", [
        targetId,
        guestUid,
      ]);
      await c.query("update status_logs set user_id=$1 where user_id=$2", [
        targetId,
        guestUid,
      ]);
      await c.query("update board_posts set user_id=$1 where user_id=$2", [
        targetId,
        guestUid,
      ]);
      await c.query("update board_replies set user_id=$1 where user_id=$2", [
        targetId,
        guestUid,
      ]);
      await c.query(
        "insert into likes(snowman_id,user_id,created_at) select snowman_id,$1,created_at from likes where user_id=$2 on conflict do nothing",
        [targetId, guestUid],
      );
      await c.query(
        "insert into visits(snowman_id,user_id,created_at) select snowman_id,$1,created_at from visits where user_id=$2 on conflict do nothing",
        [targetId, guestUid],
      );
      await c.query("delete from sessions where user_id=$1", [guestUid]);
      await c.query("delete from users where id=$1", [guestUid]);
    }
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}

async function handleKakaoAuth(path, params, cookies, session) {
  check(kakaoKey, "카카오 키가 필요합니다");
  if (path === "auth/kakao") {
    const state = randomUUID();
    return redirect(
      "https://kauth.kakao.com/oauth/authorize?" +
        new URLSearchParams({
          client_id: kakaoKey,
          redirect_uri: kakaoRedirect,
          response_type: "code",
          state,
        }),
      {
        status: 302,
        cookies: [serializeCookie("state", state, { maxAge: 600 })],
      },
    );
  }
  check(
    params.code && params.state && params.state === cookies.state,
    "로그인을 다시 시작하세요",
  );
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: kakaoKey,
    redirect_uri: kakaoRedirect,
    code: params.code,
  });
  if (env.KAKAO_CLIENT_SECRET) {
    body.set("client_secret", env.KAKAO_CLIENT_SECRET);
  }
  const token = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    body,
  }).then((r) => r.json());
  check(token.access_token, "카카오 키와 리다이렉트 주소를 확인하세요");
  const user = await fetch("https://kapi.kakao.com/v2/user/me", {
    headers: { Authorization: "Bearer " + token.access_token },
  }).then((r) => r.json());
  check(user.id, "로그인 실패");
  const kakaoId = String(user.id);
  const nick = user.properties?.nickname || "눈꽃 친구";
  if (session?.uid && session.user?.kakao_id?.startsWith("guest-")) {
    await mergeGuestIntoKakao(session.uid, kakaoId, nick);
  }
  return loginResponse(kakaoId, nick);
}

const areaCache = (globalThis.__snowlogAreaCache ??= new Map());
const placeCache = (globalThis.__snowlogPlaceCache ??= new Map());
const PLACE_TTL_MS = 300000;

function inKorea(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 32 &&
    lat <= 40 &&
    lng >= 124 &&
    lng <= 132.5
  );
}

async function searchPlaces(query) {
  const key = query.toLowerCase();
  const hit = placeCache.get(key);
  if (hit && Date.now() < hit.exp) return hit.list;

  let list = [];

  // 1) Kakao Local Keyword Search (권한 활성 시 한국 장소·건물명 검색 정확도 최상)
  if (kakaoKey) {
    try {
      const sp = new URLSearchParams({ query, size: "6" });
      const r = await fetch(
        "https://dapi.kakao.com/v2/local/search/keyword.json?" + sp,
        {
          headers: { Authorization: "KakaoAK " + kakaoKey },
          signal: AbortSignal.timeout(3500),
        },
      );
      if (r.ok) {
        const docs = (await r.json())?.documents || [];
        list = docs
          .map((d) => ({
            name: clean(d.place_name, 60),
            address: clean(d.road_address_name || d.address_name, 90),
            lat: Number(d.y),
            lng: Number(d.x),
          }))
          .filter((p) => p.name && inKorea(p.lat, p.lng));
      }
    } catch {
      // 폴백으로 진행
    }
  }

  // 2) OpenStreetMap Nominatim 한국 장소·주소 검색 (키 불필요)
  if (!list.length) {
    try {
      const sp = new URLSearchParams({
        format: "jsonv2",
        "accept-language": "ko",
        countrycodes: "kr",
        addressdetails: "1",
        limit: "6",
        q: query,
      });
      const r = await fetch(
        "https://nominatim.openstreetmap.org/search?" + sp,
        {
          headers: {
            "User-Agent": "Snowlog/1.0 (https://snowlog.madcamp-kaist.org)",
            "Accept-Language": "ko",
          },
          signal: AbortSignal.timeout(4500),
        },
      );
      if (r.ok) {
        const rows = (await r.json()) || [];
        list = rows
          .map((d) => {
            const a = d.address || {};
            const region = joinUniqueParts([
              a.province || a.state || a.city,
              a.city_district || a.borough || a.county || a.city || a.town,
              a.suburb || a.quarter || a.neighbourhood || a.village,
            ]);
            const shortName =
              clean(d.name, 60) ||
              clean((d.display_name || "").split(",")[0], 60) ||
              region;
            return {
              name: shortName,
              address: region || clean(d.display_name, 90),
              lat: Number(d.lat),
              lng: Number(d.lon),
            };
          })
          .filter((p) => p.name && inKorea(p.lat, p.lng));
      }
    } catch {
      // 빈 목록 반환
    }
  }

  if (placeCache.size >= 200) {
    placeCache.delete(placeCache.keys().next().value);
  }
  placeCache.set(key, { list, exp: Date.now() + PLACE_TTL_MS });
  return list;
}

function joinUniqueParts(parts) {
  const out = [];
  for (const raw of parts) {
    const s = clean(raw, 40);
    if (!s) continue;
    if (out.some((prev) => prev === s || prev.includes(s) || s.includes(prev))) {
      const idx = out.findIndex((prev) => s.includes(prev) && s.length > prev.length);
      if (idx !== -1) out[idx] = s;
      continue;
    }
    out.push(s);
    if (out.length >= 3) break;
  }
  return out.join(" ").slice(0, 60);
}

async function resolveArea(lat, lng) {
  const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  if (areaCache.has(key)) return areaCache.get(key);

  let area = "";

  // 1) Kakao Local API (설정되어 있고 권한이 활성화된 경우 가장 정확한 한국 행정구역 반환)
  if (kakaoKey) {
    try {
      const search = new URLSearchParams({ x: String(lng), y: String(lat) });
      const r = await fetch(
        "https://dapi.kakao.com/v2/local/geo/coord2regioncode.json?" + search,
        {
          headers: { Authorization: "KakaoAK " + kakaoKey },
          signal: AbortSignal.timeout(3500),
        },
      );
      if (r.ok) {
        const doc = (await r.json())?.documents?.[0];
        area = clean(
          doc?.address_name ||
            joinUniqueParts([
              doc?.region_1depth_name,
              doc?.region_2depth_name,
              doc?.region_3depth_name,
            ]),
          60,
        );
      }
    } catch {
      // 폴백으로 진행
    }
  }

  // 2) OpenStreetMap Nominatim (한국어 행정구역, 키 불필요)
  if (!area) {
    try {
      const search = new URLSearchParams({
        format: "jsonv2",
        "accept-language": "ko",
        zoom: "14",
        lat: String(lat),
        lon: String(lng),
      });
      const r = await fetch(
        "https://nominatim.openstreetmap.org/reverse?" + search,
        {
          headers: {
            "User-Agent": "Snowlog/1.0 (https://snowlog.madcamp-kaist.org)",
            "Accept-Language": "ko",
          },
          signal: AbortSignal.timeout(4000),
        },
      );
      if (r.ok) {
        const data = await r.json();
        const a = data?.address || {};
        area = joinUniqueParts([
          a.province || a.state || a.city,
          a.city_district || a.borough || a.county || a.city || a.town,
          a.suburb || a.quarter || a.neighbourhood || a.village,
        ]);
      }
    } catch {
      // 다음 폴백으로 진행
    }
  }

  // 3) BigDataCloud 무료 역지오코딩 폴백 (한국어)
  if (!area) {
    try {
      const search = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lng),
        localityLanguage: "ko",
      });
      const r = await fetch(
        "https://api.bigdatacloud.net/data/reverse-geocode-client?" + search,
        { signal: AbortSignal.timeout(3500) },
      );
      if (r.ok) {
        const data = await r.json();
        area = joinUniqueParts([
          data?.principalSubdivision,
          data?.city,
          data?.locality,
        ]);
      }
    } catch {
      // 모든 조회 실패 시 빈 문자열 반환 (사용자가 직접 입력 가능)
    }
  }

  if (area) {
    if (areaCache.size >= 500) {
      areaCache.delete(areaCache.keys().next().value);
    }
    areaCache.set(key, area);
  }
  return area;
}

export async function handleAuthGet({ path, kind, params, session }) {
  const { uid, user, cookies } = session;
  if (path === "me") {
    const season = seasonOf(params);
    const currentYear = Number(
      new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Seoul",
        year: "numeric",
      }).format(new Date()),
    );
    const years = await seasonYears(season);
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
    let openReports = 0;
    if (isAdmin(user)) {
      const repRow = await one(
        "select count(*)::int cnt from reports where status='open'",
      ).catch(() => null);
      openReports = repRow?.cnt ?? 0;
    }
    return json({
      name: user?.nickname,
      username: user?.username || null,
      hasPassword: Boolean(user?.has_password),
      guest: Boolean(user?.kakao_id?.startsWith("guest-")),
      admin: isAdmin(user),
      openReports,
      demo: !prod,
      kakao: !!kakaoKey,
      map: env.NEXT_PUBLIC_KAKAO_JS_KEY,
      ai: ai(),
      offSeason: await isOffSeason(season),
      years,
      myStats,
    });
  }
  if (path === "notifications") {
    if (!uid) return json([]);
    const rows = await q(
      `select * from (
        select 'like' kind, l.snowman_id target_id, s.name title, s.season,
               coalesce(u.nickname, '방문자') actor, '' preview,
               (extract(epoch from l.created_at)*1000)::bigint created
        from likes l
        join snowmen s on s.id = l.snowman_id
        left join users u on u.id = l.user_id
        where s.user_id = $1 and l.user_id <> $1
        union all
        select 'visit' kind, v.snowman_id target_id, s.name title, s.season,
               coalesce(u.nickname, '방문자') actor, '' preview,
               (extract(epoch from v.created_at)*1000)::bigint created
        from visits v
        join snowmen s on s.id = v.snowman_id
        left join users u on u.id = v.user_id
        where s.user_id = $1 and v.user_id <> $1
        union all
        select 'comment' kind, c.snowman_id target_id, s.name title, s.season,
               coalesce(u.nickname, '방문자') actor, left(c.content, 60) preview,
               (extract(epoch from c.created_at)*1000)::bigint created
        from comments c
        join snowmen s on s.id = c.snowman_id
        left join users u on u.id = c.user_id
        where s.user_id = $1 and c.user_id <> $1
        union all
        select 'status' kind, sl.snowman_id target_id, s.name title, s.season,
               coalesce(u.nickname, '방문자') actor,
               case sl.status when 'alive' then '생존 중' when 'melting' then '녹는 중' else '사라짐' end preview,
               (extract(epoch from sl.observed_at)*1000)::bigint created
        from status_logs sl
        join snowmen s on s.id = sl.snowman_id
        left join users u on u.id = sl.user_id
        where s.user_id = $1 and (sl.user_id is null or sl.user_id <> $1)
        union all
        select 'board_reply' kind, br.post_id target_id, bp.title title, 'winter' season,
               coalesce(u.nickname, '운영팀') actor, left(br.content, 60) preview,
               (extract(epoch from br.created_at)*1000)::bigint created
        from board_replies br
        join board_posts bp on bp.id = br.post_id
        left join users u on u.id = br.user_id
        where bp.user_id = $1 and (br.user_id is null or br.user_id <> $1)
      ) feed_events
      order by created desc
      limit 20`,
      uid,
    );
    return json(rows);
  }
  if (kind === "auth") {
    return handleKakaoAuth(path, params, cookies, session).catch(failure);
  }
  if (path === "area") {
    check(uid, "로그인해 주세요", 401);
    const lat = Number(params.lat);
    const lng = Number(params.lng);
    check(
      Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        Math.abs(lat) <= 90 &&
        Math.abs(lng) <= 180,
      "올바른 좌표가 아닙니다",
    );
    return json(await resolveArea(lat, lng));
  }
  if (path === "places") {
    const query = clean(params.q, 60);
    if (query.length < 2) return json([]);
    return json(await searchPlaces(query));
  }
  return null;
}

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "root",
  "system",
  "operator",
  "snowlog",
  "sandlog",
  "manager",
  "staff",
  "official",
  "support",
  "twinkle",
]);

function isReservedUsername(username) {
  return (
    RESERVED_USERNAMES.has(username) ||
    username.startsWith("admin") ||
    username.startsWith("system")
  );
}

export async function handleAuthWrite({ req, method, path, session }) {
  if (method === "POST" && path === "demo" && !prod) {
    return await loginResponse(
      "demo-" + randomUUID(),
      "눈꽃" + Math.floor(Math.random() * 9999),
    );
  }
  if (method === "POST" && path === "auth/register") {
    const b = await req.json().catch(() => null);
    const username = clean(b?.username, 20).toLowerCase();
    const password = typeof b?.password === "string" ? b.password : "";
    check(
      /^[a-z0-9_]{3,20}$/.test(username),
      "아이디는 영문 소문자·숫자·밑줄(_) 3~20자로 입력해 주세요.",
    );
    check(
      !isReservedUsername(username),
      "사용할 수 없는 아이디예요. 다른 아이디를 입력해 주세요.",
    );
    check(
      password.length >= 6 && password.length <= 72,
      "비밀번호는 6~72자로 입력해 주세요.",
    );
    const isGuestSession = Boolean(
      session.uid && session.user?.kakao_id?.startsWith("guest-"),
    );
    const nickname =
      clean(b?.nickname, 20) ||
      (isGuestSession ? session.user?.nickname : "") ||
      username;
    const dup = await one(
      "select id from users where lower(username)=$1 or kakao_id=$2",
      username,
      "local-" + username,
    );
    check(!dup, "이미 사용 중인 아이디예요.", 409);

    const passwordHash = hashPassword(password);
    let userId;
    let upgraded = false;
    if (isGuestSession) {
      await q(
        "update users set kakao_id=$1, username=$2, password_hash=$3, nickname=$4 where id=$5",
        "local-" + username,
        username,
        passwordHash,
        nickname,
        session.uid,
      );
      userId = session.uid;
      upgraded = true;
    } else {
      const created = await one(
        "insert into users(kakao_id,nickname,username,password_hash) values($1,$2,$3,$4) returning id",
        "local-" + username,
        nickname,
        username,
        passwordHash,
      );
      userId = created.id;
    }
    return await issueSessionJson(
      userId,
      { ok: true, upgraded, name: nickname, username },
      session.token,
    );
  }
  if (method === "POST" && path === "auth/login") {
    const b = await req.json().catch(() => null);
    const username = clean(b?.username, 20).toLowerCase();
    const password = typeof b?.password === "string" ? b.password : "";
    check(
      username && password,
      "아이디와 비밀번호를 모두 입력해 주세요.",
    );
    // IP 분산 브루트포스 방어: 아이디 단위로도 10분당 8회로 제한합니다.
    checkKeyRateLimit("login-user", username, 8, 600000);
    const row = await one(
      "select id, nickname, username, kakao_id, role, password_hash from users where lower(username)=$1",
      username,
    );
    // 존재하지 않는 아이디에도 동일한 scrypt 연산을 수행해 타이밍 오라클(계정 열거)을 방지합니다.
    const matched = verifyPassword(
      password,
      row?.password_hash || DUMMY_PASSWORD_HASH,
    );
    check(
      Boolean(row) && matched,
      "아이디 또는 비밀번호가 맞지 않아요.",
      401,
    );
    clearRateLimit("local-login", req);
    clearKeyRateLimit("login-user", username);
    return await issueSessionJson(
      row.id,
      {
        ok: true,
        name: row.nickname,
        username: row.username,
        admin: isAdmin(row),
      },
      session.token,
    );
  }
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
    return await loginResponse("guest-" + randomUUID(), nick);
  }
  if (method === "PATCH" && path === "me") {
    check(session.uid, "로그인해 주세요", 401);
    const b = await req.json().catch(() => null);
    const nickname = clean(b?.nickname, 20);
    check(nickname.length >= 2, "닉네임은 2~20자로 입력해 주세요.");
    await q("update users set nickname=$1 where id=$2", nickname, session.uid);
    return json({ ok: true, name: nickname });
  }
  if (method === "POST" && path === "me/password") {
    check(session.uid, "로그인해 주세요", 401);
    const b = await req.json().catch(() => null);
    const currentPassword =
      typeof b?.currentPassword === "string" ? b.currentPassword : "";
    const newPassword = typeof b?.newPassword === "string" ? b.newPassword : "";
    check(currentPassword, "현재 비밀번호를 입력해 주세요.");
    check(
      newPassword.length >= 6 && newPassword.length <= 72,
      "새 비밀번호는 6~72자로 입력해 주세요.",
    );
    const row = await one(
      "select password_hash from users where id=$1",
      session.uid,
    );
    check(row?.password_hash, "비밀번호 변경은 일반 계정에서만 가능해요.");
    check(
      verifyPassword(currentPassword, row.password_hash),
      "현재 비밀번호가 맞지 않아요.",
      401,
    );
    check(
      currentPassword !== newPassword,
      "새 비밀번호는 현재 비밀번호와 다르게 설정해 주세요.",
    );
    await q(
      "update users set password_hash=$1 where id=$2",
      hashPassword(newPassword),
      session.uid,
    );
    await q(
      "delete from sessions where user_id=$1 and token::text<>$2",
      session.uid,
      session.token,
    );
    return json({ ok: true });
  }
  if (method === "DELETE" && path === "me") {
    check(session.uid, "로그인해 주세요", 401);
    check(!isAdmin(session.user), "매니저 계정은 탈퇴할 수 없어요.", 403);
    const b = await req.json().catch(() => ({}));
    const row = await one(
      "select password_hash from users where id=$1",
      session.uid,
    );
    check(row, "계정을 찾을 수 없어요.", 404);
    if (row.password_hash) {
      const pw = typeof b?.password === "string" ? b.password : "";
      check(pw, "탈퇴 확인을 위해 비밀번호를 입력해 주세요.");
      check(verifyPassword(pw, row.password_hash), "비밀번호가 맞지 않아요.", 401);
    } else {
      check(
        clean(b?.confirm, 10) === "탈퇴",
        "탈퇴 확인 문구(‘탈퇴’)를 정확히 입력해 주세요.",
      );
    }

    let removedFiles = [];
    const c = await db.connect();
    try {
      await c.query("BEGIN");
      const photos = (
        await c.query(
          "select p.image_url from photos p join snowmen s on s.id=p.snowman_id where s.user_id=$1",
          [session.uid],
        )
      ).rows;
      const shares = (
        await c.query(
          "select sh.image_url from shares sh join snowmen s on s.id=sh.snowman_id where s.user_id=$1",
          [session.uid],
        )
      ).rows;
      removedFiles = [...photos, ...shares].map((r) => r.image_url);
      await c.query("delete from users where id=$1", [session.uid]);
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    } finally {
      c.release();
    }

    invalidateSeasonCache();
    await Promise.all(
      removedFiles
        .filter((u) => u && !u.startsWith("/samples/"))
        .map((u) => unlink(filename(u)).catch(() => {})),
    );
    return json({ ok: true }, { cookies: [clearCookie("sid")] });
  }
  if (method === "POST" && path === "logout") {
    check(session.uid, "로그인해 주세요", 401);
    await q("delete from sessions where token=$1", session.token);
    return json(true, { cookies: [clearCookie("sid")] });
  }
  return null;
}
