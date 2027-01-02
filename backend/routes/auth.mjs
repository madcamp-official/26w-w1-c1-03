import { randomUUID } from "node:crypto";
import {
  adminAddressOk,
  adminLoginResponse,
  adminPasswordOk,
  adminReady,
  ai,
  check,
  clean,
  clearCookie,
  env,
  failure,
  isAdmin,
  isOffSeason,
  json,
  kakaoKey,
  kakaoRedirect,
  loginResponse,
  one,
  prod,
  q,
  redirect,
  seasonOf,
  serializeCookie,
} from "../core.mjs";

async function handleKakaoAuth(path, params, cookies) {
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
  return loginResponse(String(user.id), user.properties?.nickname || "눈꽃 친구");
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
      admin: isAdmin(user),
      demo: !prod,
      kakao: !!kakaoKey,
      map: env.NEXT_PUBLIC_KAKAO_JS_KEY,
      ai: ai(),
      offSeason: await isOffSeason(season),
      years,
      myStats,
    });
  }
  if (kind === "auth") {
    return handleKakaoAuth(path, params, cookies).catch(failure);
  }
  if (path === "area") {
    check(kakaoKey && uid);
    const search = new URLSearchParams({
      x: Number(params.lng),
      y: Number(params.lat),
    });
    const r = await fetch(
      "https://dapi.kakao.com/v2/local/geo/coord2regioncode.json?" + search,
      { headers: { Authorization: "KakaoAK " + kakaoKey } },
    );
    return json((await r.json()).documents?.[0]?.address_name || "");
  }
  return null;
}

export async function handleAuthWrite({ req, method, path, session }) {
  if (method === "POST" && path === "demo" && !prod) {
    return await loginResponse(
      "demo-" + randomUUID(),
      "눈꽃" + Math.floor(Math.random() * 9999),
    );
  }
  if (method === "POST" && path === "admin/login") {
    const b = await req.json().catch(() => null);
    check(adminAddressOk(b?.key), "경로 없음", 404);
    check(
      adminReady(),
      "관리자 로그인이 꺼져 있어요. 서버의 ADMIN_PASSWORD를 확인해 주세요.",
      503,
    );
    check(adminPasswordOk(b?.password), "비밀번호가 맞지 않아요.", 401);
    return await adminLoginResponse();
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
  if (method === "POST" && path === "logout") {
    check(session.uid, "로그인해 주세요", 401);
    await q("delete from sessions where token=$1", session.token);
    return json(true, { cookies: [clearCookie("sid")] });
  }
  return null;
}
