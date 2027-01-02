import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { db } from "../db.mjs";
import {
  ai,
  check,
  checkKeyRateLimit,
  clean,
  consumeAnalysis,
  distanceKm,
  escapeLike,
  filename,
  freshSql,
  isAdmin,
  isManagerAuthor,
  isOffSeason,
  invalidateSeasonCache,
  isVerified,
  json,
  one,
  photo,
  popularityOrder,
  publicRow,
  q,
  seasonOf,
  selectPost,
  shoreOptions,
  statusCode,
  verifySnowman,
} from "../core.mjs";
import { mix } from "../../src/lib/mix.mjs";
import { predict, forecastWeather, siteOptions } from "../../src/lib/melt.mjs";
import { clearFiles } from "../../src/lib/illustrate.mjs";
import { normalize } from "../../src/lib/snowmoji.mjs";
import { verifyVisitWithAi } from "../ai-client.mjs";
import { readTide, predictSand, rainAhead } from "../../src/lib/tide.mjs";
import { skies } from "../../src/lib/sky.mjs";
import { snowCover } from "../../src/lib/snowcover.mjs";
import { randomSnowmanName, randomSandcastleName } from "../../src/lib/names.mjs";

const MAX_ALIVE_AGE_MS = {
  winter: 30 * 86400000,
  summer: 7 * 86400000,
};

function isTooOldToBeAlive(takenMs, season, now = Date.now()) {
  const limit = MAX_ALIVE_AGE_MS[season === "summer" ? "summer" : "winter"];
  return Number.isFinite(takenMs) && now - takenMs > limit;
}

async function sandForecast(p, id) {
  const tide = await readTide(+p.lat, +p.lng, +p.taken);
  const value = predictSand(p, tide);
  if (id && value.stamp && value.state !== "old") {
    await q(
      `insert into survival_predictions(snowman_id,predicted_gone_at,model_version,weather_at)
        select $1,$2,'sand1',$3 where not exists(select from survival_predictions where snowman_id=$1 and weather_at=$3 and predicted_gone_at is not distinct from $2::timestamptz)`,
      id,
      value.gone ? new Date(value.gone) : null,
      new Date(value.stamp),
    ).catch(() => {});
  }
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
  check(/^\d{1,15}$/.test(id || ""), "게시물 번호가 올바르지 않습니다", 400);
  const p = await one(selectPost + " where f.id=$2", uid, id);
  check(p, "삭제된 게시물입니다", 404);
  const authorUser =
    p.user_id && (await one("select role,kakao_id from users where id=$1", p.user_id));
  p.authorManager = isManagerAuthor(authorUser?.role, authorUser?.kakao_id);
  const rawComments = await q(
    "select c.id,content body,u.nickname,(c.user_id=$2) mine,u.role author_role,u.kakao_id author_kakao_id from comments c join users u on u.id=c.user_id where snowman_id=$1 order by c.id",
    id,
    uid,
  );
  p.comments = rawComments.map(({ author_role, author_kakao_id, ...c }) => ({
    ...c,
    mine: Boolean(c.mine),
    manager: isManagerAuthor(author_role, author_kakao_id),
  }));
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

async function listPosts(params, uid) {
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
  const args = [
    uid,
    sort === "popular" ? "%" : "%" + escapeLike(area.slice(0, 50)) + "%",
  ];
  const searchMatch =
    "(area ilike $2 escape '\\' or name ilike $2 escape '\\' or intro ilike $2 escape '\\')";
  let sql = selectPost + ` where f.season='${season}' and ${searchMatch}`;
  if (bounds) {
    const box = bounds.split(",").map(Number);
    check(box.length === 4 && box.every(Number.isFinite));
    const includeGone = params.includeGone === "1";
    sql +=
      " and lat between $3 and $4 and lng between $5 and $6" +
      (includeGone ? "" : " and status<>'사라짐'");
    args.push(...box);
  }
  if (filter === "mine") sql += " and f.user_id=$1";
  if (filter === "liked") {
    sql +=
      " and exists(select from likes where snowman_id=f.id and user_id=$1)";
  }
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
  if (sort === "urgent" && !bounds && filter !== "archive") {
    sql += " and status<>'사라짐'";
  }
  check(
    Number.isSafeInteger(+offset) && +offset >= 0 && +offset <= 2400,
    "조회 범위를 벗어났어요.",
  );

  if (sort === "mix" && !bounds && !personal && !area.trim()) {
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
      select candidates.*,${searchMatch} as eligible, ${km} km from (${selectPost}${mixFilter}) candidates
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

  if (filter === "archive") {
    args.push((params.seed || randomUUID()).slice(0, 64));
  }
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

async function mutatePost(id, uid, b, action, admin = false) {
  const season = seasonOf(
    id ? await one("select season from snowmen where id=$1", id) : b,
  );
  const photoBytes =
    action !== "delete" && b.photo ? await photo(b.photo) : null;
  const stForCheck = action === "history" ? statusCode(b.status) : null;
  if (
    photoBytes &&
    (action !== "history" || stForCheck !== "gone") &&
    ai() &&
    !isVerified(uid, photoBytes, season)
  ) {
    await verifySnowman(uid, photoBytes, true, season);
  }
  // 제보는 누구나, 삭제는 작성자와 관리자가, 수정은 작성자만 할 수 있습니다.
  const anyOwner = action === "history" || (action === "delete" && admin);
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
          anyOwner
            ? "select * from snowmen where id=$1 for update"
            : "select * from snowmen where user_id=$1 and id=$2 for update",
          ...(anyOwner ? [id] : [uid, id]),
        )
      )[0];
    check(
      !id || old,
      anyOwner
        ? "존재하지 않는 눈사람입니다"
        : "작성자만 변경할 수 있습니다",
      anyOwner ? 404 : 403,
    );
    if (action === "history" && old && String(old.user_id) !== String(uid)) {
      check(
        photoBytes,
        "다른 사람의 눈사람 상태를 제보하려면 현장 사진이 필요해요.",
        400,
      );
    }
    let log = null;
    if (action === "delete") {
      removed = await run(
        "select image_url from photos where snowman_id=$1 union all select image_url from shares where snowman_id=$1",
        id,
      );
      await run("delete from snowmen where id=$1", id);
    } else {
      const st = statusCode(b.status);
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
        const tooOld = isTooOldToBeAlive(+b.taken, season);
        const finalStatus = tooOld ? "gone" : st;
        const goneAt =
          finalStatus === "gone"
            ? old?.gone_at || (tooOld ? new Date(+b.taken) : new Date())
            : null;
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
          finalStatus,
          new Date(+b.taken),
          +b.sun,
          clean(b.shape, 15),
          goneAt,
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
          if (finalStatus !== old.status) {
            await run(
              "insert into status_logs(snowman_id,user_id,status) values($1,$2,$3)",
              id,
              uid,
              finalStatus,
            );
          }
        } else {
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
      }
      const traits =
        !log && season === "winter" && b.traits && typeof b.traits === "object"
          ? JSON.stringify(normalize(b.traits))
          : null;
      if (traits && !b.photo) {
        await run(
          "update photos set traits=$1 where snowman_id=$2 and status_log_id is null",
          traits,
          id,
        );
      }
      if (photoBytes) {
        const bytes = photoBytes;
        fresh = "/api/photo/" + randomUUID();
        await mkdir(".uploads", { recursive: true });
        await writeFile(filename(fresh), bytes);
        if (!log) {
          removed = await run(
            "delete from photos where snowman_id=$1 and status_log_id is null returning image_url",
            id,
          );
        }
        const pic = (
          await run(
            "insert into photos(snowman_id,status_log_id,image_url,traits) values($1,$2,$3,$4) returning id",
            id,
            log,
            fresh,
            traits,
          )
        )[0];
        if (b.analysis && !log) {
          await run(
            "insert into ai_analyses(snowman_id,photo_id,height_cm,shape,sun_exposure,detected_status,raw_response) values($1,$2,$3,$4,$5,$6,$7)",
            id,
            pic.id,
            +b.analysis.size,
            clean(b.analysis.shape, 15),
            season === "summer" ? null : b.analysis.sun == 1 ? "high" : "low",
            statusCode(b.analysis.status),
            JSON.stringify(b.analysis),
          );
        }
      }
    }
    await c.query("COMMIT");
    invalidateSeasonCache();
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

export async function handlePostsGet({ path, kind, id, params, session }) {
  const { uid } = session;
  if (path === "posts") return await listPosts(params, uid);
  if (kind === "posts") return await getPost(id, uid);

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

  if (path === "snow-cover") {
    return json((await snowCover()) ?? { at: null });
  }

  if (path === "countdown") {
    const ids = String(params.ids ?? "")
      .split(",")
      .filter(Boolean);
    check(ids.length <= 48 && ids.every((v) => /^\d{1,15}$/.test(v)));
    if (!ids.length) return json({});
    const found = await q(
      selectPost + " where f.id=any($2::bigint[]) and f.status<>'사라짐'",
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
    check(/^\d{1,15}$/.test(id || ""), "게시물 번호가 올바르지 않습니다", 400);
    const p = await one(selectPost + " where f.id=$2", uid, id);
    check(p, "게시물 없음", 404);
    if (p.status === "사라짐") return json({ state: "gone" });
    if (p.season === "summer") {
      return json(await withRain(p, await sandForecast(p, id)));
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
        select $1,$2,'v2', $3 where not exists(select from survival_predictions where snowman_id=$1 and weather_at=$3 and predicted_gone_at is not distinct from $2::timestamptz)`,
        id,
        value.gone ? new Date(value.gone) : null,
        new Date(w.stamp),
      );
    }
    return json(value);
  }

  return null;
}

export async function handlePostsWrite({ req, method, path, kind, id, action, subId, session }) {
  if (path !== "preview" && path !== "analyze" && kind !== "posts") {
    return null;
  }
  const { uid } = session;
  check(uid, "로그인해 주세요", 401);
  check(
    Number(req.headers.get("content-length") || 0) < 9000000,
    "파일이 너무 큽니다",
    413,
  );
  const b =
    method === "DELETE"
      ? await req.json().catch(() => ({}))
      : await req.json();
  check(
    !b?.photo || (typeof b.photo === "string" && b.photo.length <= 6000000),
    "사진 크기가 너무 큽니다",
    413,
  );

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
    return json(predict({ ...b, created: Date.now(), observed: b.taken }, w));
  }

  if (path === "analyze") {
    checkKeyRateLimit("ai-user-min", uid, 6, 60000);
    checkKeyRateLimit("ai-user-hr", uid, 25, 3600000);
    const bytes = await photo(b.photo);
    const found = await verifySnowman(uid, bytes, true, seasonOf(b));
    return json(found);
  }

  if (kind === "posts") {
    if (method === "POST" && !id) {
      if (session.user?.kakao_id?.startsWith("guest-")) {
        checkKeyRateLimit("guest-post-hr", uid, 6, 3600000);
      }
      return await mutatePost(null, uid, b, "new");
    }
    check(/^\d{1,15}$/.test(id || ""), "게시물 번호가 올바르지 않습니다", 400);
    if (method === "DELETE" && action === "comment") {
      check(/^\d{1,15}$/.test(subId || ""), "댓글 번호가 올바르지 않습니다");
      const comment = await one(
        "select id, user_id from comments where id=$1 and snowman_id=$2",
        subId,
        id,
      );
      check(comment, "이미 삭제된 댓글입니다", 404);
      check(
        isAdmin(session.user) || String(comment.user_id) === String(uid),
        "본인 댓글이나 관리자만 삭제할 수 있어요.",
        403,
      );
      await q("delete from comments where id=$1 and snowman_id=$2", subId, id);
      return json(true);
    }
    if (action) check(method === "POST", "POST 요청만 가능해요.", 405);
    if (method === "PUT" || method === "DELETE") {
      return await mutatePost(
        id,
        uid,
        b,
        method === "PUT" ? "edit" : "delete",
        isAdmin(session.user),
      );
    }
    if (action === "history") return await mutatePost(id, uid, b, "history");
    if (action === "like") {
      const liked = Boolean(b.liked);
      if (liked) {
        const exists = await one("select id from snowmen where id=$1", id);
        check(exists, "존재하지 않는 게시물입니다", 404);
      }
      await q(
        liked
          ? "insert into likes(user_id,snowman_id) values($1,$2) on conflict do nothing"
          : "delete from likes where user_id=$1 and snowman_id=$2",
        uid,
        id,
      );
      const countRow = await one(
        "select count(*)::int hearts from likes where snowman_id=$1",
        id,
      );
      return json({
        ok: true,
        liked,
        hearts: countRow?.hearts ?? 0,
      });
    }
    if (action === "visit") {
      if (b.visited === false) {
        await q("delete from visits where user_id=$1 and snowman_id=$2", uid, id);
        return json({ ok: true, visited: false });
      }
      const target = await one(
        "select s.id,s.latitude lat,s.longitude lng,s.location_visibility visibility,s.status,s.season,s.updated_at::text version,(select image_url from photos where snowman_id=s.id and status_log_id is null order by id desc limit 1) original from snowmen s where s.id=$1",
        id,
      );
      check(target, "존재하지 않는 눈사람입니다", 404);
      check(
        target.status !== "gone",
        "이미 사라진 눈사람에는 방문 도장을 남길 수 없어요.",
        400,
      );
      if (b.method === "gps") {
        const lat = Number(b.lat),
          lng = Number(b.lng);
        check(
          Number.isFinite(lat) &&
            Number.isFinite(lng) &&
            Math.abs(lat) <= 90 &&
            Math.abs(lng) <= 180,
          "현재 위치 좌표를 확인할 수 없어요.",
        );
        const km = distanceKm(lat, lng, Number(target.lat), Number(target.lng));
        const limitKm = target.visibility === "exact" ? 0.3 : 1.5;
        check(
          km <= limitKm,
          `눈사람에서 약 ${km < 1 ? Math.round(km * 1000) + "m" : km.toFixed(1) + "km"} 떨어져 있어요. ${limitKm < 1 ? Math.round(limitKm * 1000) + "m" : limitKm + "km"} 이내에서 GPS 인증해 주세요.`,
          422,
        );
      } else if (b.method === "photo") {
        checkKeyRateLimit("ai-visit-min", uid, 5, 60000);
        checkKeyRateLimit("ai-visit-hr", uid, 20, 3600000);
        check(
          b.consent === true,
          "방문 사진 비교 전 전송 동의가 필요해요.",
          400,
        );
        check(
          target.original,
          "등록된 원본 사진이 없는 게시물은 GPS 인증만 가능해요.",
          400,
        );
        check(
          ai(),
          "사진 인증이 꺼져 있어요. GPS 위치 인증을 이용해 주세요.",
          503,
        );
        const bytes = await photo(b.photo).catch(() =>
          check(false, "사진을 읽지 못했어요."),
        );
        const original = await readFile(filename(target.original)).catch(() =>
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
          a.reduce((sum, v, i) => sum + Math.abs(v - c[i]), 0) > 2 * a.length,
          "등록 사진과 달라야 해요. 현장에서 새로 촬영해 주세요.",
          422,
        );
        consumeAnalysis();
        const match = await verifyVisitWithAi(
          original.toString("base64"),
          bytes.toString("base64"),
          target.season === "summer" ? "모래성" : "눈사람",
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
      const text = clean(b.body, 300);
      check(text);
      const exists = await one("select id from snowmen where id=$1", id);
      check(exists, "존재하지 않는 게시물입니다", 404);
      await q(
        "insert into comments(user_id,snowman_id,content) values($1,$2,$3)",
        uid,
        id,
        text,
      );
      return json(true);
    }
  }

  return null;
}
