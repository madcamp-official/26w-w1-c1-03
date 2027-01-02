import { unlink } from "node:fs/promises";
import { db } from "../db.mjs";
import {
  check,
  checkKeyRateLimit,
  clean,
  filename,
  invalidateSeasonCache,
  isAdmin,
  json,
  one,
  q,
} from "../core.mjs";

const REASONS = new Set([
  "관련 없는 사진·스팸",
  "욕설·비방·불쾌한 내용",
  "개인정보 노출",
  "허위 위치·잘못된 정보",
  "기타",
]);

export async function handleReportsGet({ path, session }) {
  if (path !== "reports") return null;
  check(session.uid, "로그인해 주세요", 401);
  check(isAdmin(session.user), "매니저 권한이 필요해요.", 403);

  const rows = await q(
    `select r.id, r.target_type, r.target_id, r.post_id, r.reason, r.detail, r.status,
            (extract(epoch from r.created_at)*1000)::bigint created,
            u.nickname reporter_name,
            s.name post_name, s.season post_season,
            coalesce(s.address, concat_ws(' ', s.sido, s.sigungu)) post_area,
            c.content comment_body,
            cu.nickname comment_author
     from reports r
     join users u on u.id = r.reporter_id
     left join snowmen s on s.id = r.post_id
     left join comments c on r.target_type = 'comment' and c.id = r.target_id
     left join users cu on cu.id = c.user_id
     order by case when r.status = 'open' then 0 else 1 end, r.id desc
     limit 100`,
  );
  return json(rows);
}

export async function handleReportsWrite({ method, path, kind, id, req, session }) {
  if (kind !== "reports") return null;
  const { uid, user } = session;
  check(uid, "로그인해 주세요", 401);

  if (method === "POST" && path === "reports") {
    if (user?.kakao_id?.startsWith("guest-")) {
      checkKeyRateLimit("guest-report-hr", uid, 3, 3600000);
    }
    const b = await req.json().catch(() => null);
    const targetType = b?.targetType === "comment" ? "comment" : b?.targetType === "post" ? "post" : "";
    const targetId = Number(b?.targetId);
    const rawReason = clean(b?.reason, 60);
    const reason = REASONS.has(rawReason) ? rawReason : rawReason.length >= 2 ? rawReason : "";
    const detail = clean(b?.detail, 200);

    check(targetType, "신고 대상 유형이 올바르지 않아요.");
    check(Number.isSafeInteger(targetId) && targetId > 0, "신고 대상 번호가 올바르지 않아요.");
    check(reason, "신고 사유를 선택해 주세요.");

    let postId = null;
    if (targetType === "post") {
      const post = await one("select id, user_id from snowmen where id=$1", targetId);
      check(post, "이미 삭제된 게시물이에요.", 404);
      check(String(post.user_id) !== String(uid), "본인이 작성한 게시물은 신고할 수 없어요.");
      postId = post.id;
    } else {
      const comment = await one("select id, snowman_id, user_id from comments where id=$1", targetId);
      check(comment, "이미 삭제된 댓글이에요.", 404);
      check(String(comment.user_id) !== String(uid), "본인이 작성한 댓글은 신고할 수 없어요.");
      postId = comment.snowman_id;
    }

    const inserted = await one(
      `insert into reports(target_type, target_id, post_id, reporter_id, reason, detail)
       values($1, $2, $3, $4, $5, $6)
       on conflict (target_type, target_id, reporter_id) do nothing
       returning id`,
      targetType,
      targetId,
      postId,
      uid,
      reason,
      detail,
    );
    check(inserted, "이미 신고한 항목이에요.", 409);
    return json({ ok: true, id: inserted.id }, { status: 201 });
  }

  if (method === "PATCH" && id) {
    check(isAdmin(user), "매니저 권한이 필요해요.", 403);
    check(/^\d{1,15}$/.test(id), "신고 번호가 올바르지 않아요.");
    const b = await req.json().catch(() => null);
    const nextStatus = b?.status === "dismissed" ? "dismissed" : "resolved";
    const deleteTarget = Boolean(b?.deleteTarget);

    const report = await one("select * from reports where id=$1", id);
    check(report, "신고 내역을 찾을 수 없어요.", 404);

    let removedFiles = [];
    const c = await db.connect();
    try {
      await c.query("BEGIN");
      if (deleteTarget) {
        if (report.target_type === "comment") {
          await c.query("delete from comments where id=$1", [report.target_id]);
          await c.query(
            "update reports set status='resolved', resolved_at=now() where target_type='comment' and target_id=$1 and status='open'",
            [report.target_id],
          );
        } else if (report.target_type === "post" && report.post_id) {
          const photos = (
            await c.query("select image_url from photos where snowman_id=$1", [report.post_id])
          ).rows;
          const shares = (
            await c.query("select image_url from shares where snowman_id=$1", [report.post_id])
          ).rows;
          removedFiles = [...photos, ...shares].map((r) => r.image_url);
          await c.query("delete from snowmen where id=$1", [report.post_id]);
        }
      } else {
        await c.query(
          "update reports set status=$1, resolved_at=now() where id=$2",
          [nextStatus, id],
        );
      }
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    } finally {
      c.release();
    }

    if (deleteTarget && report.target_type === "post") {
      invalidateSeasonCache();
      await Promise.all(
        removedFiles
          .filter((u) => u && !u.startsWith("/samples/"))
          .map((u) => unlink(filename(u)).catch(() => {})),
      );
    }

    return json({ ok: true });
  }

  return null;
}
