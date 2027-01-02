import { check, clean, escapeLike, isAdmin, isManagerAuthor, json, one, q } from "../core.mjs";

const validCat = (c) => ["notice", "qna", "complaint"].includes(c);

function shapeAuthor(row) {
  if (!row) return row;
  const { author_role, author_kakao_id, ...rest } = row;
  return {
    ...rest,
    authorManager: isManagerAuthor(author_role, author_kakao_id),
  };
}

export async function handleBoardGet({ kind, id, params, session }) {
  if (kind !== "board") return null;
  const { uid } = session;

  if (!id) {
    const cat = validCat(params.category) ? params.category : null;
    const search = escapeLike(clean(params.q, 60));
    const rows = await q(
      `select bp.id, bp.category, bp.title, bp.content, bp.pinned, bp.resolved,
              (extract(epoch from bp.created_at)*1000)::bigint created,
              coalesce(u.nickname, '작성자') author,
              u.role author_role,
              u.kakao_id author_kakao_id,
              (bp.user_id is not null and bp.user_id = $1) mine,
              (select count(*)::int from board_replies br where br.post_id = bp.id) replies
       from board_posts bp
       left join users u on u.id = bp.user_id
       where ($2::text is null or bp.category = $2)
         and ($3::text = '' or bp.title ilike '%' || $3 || '%' escape '\\' or bp.content ilike '%' || $3 || '%' escape '\\')
       order by bp.pinned desc, bp.id desc
       limit 60`,
      uid,
      cat,
      search,
    );
    return json(rows.map(shapeAuthor));
  }

  check(/^\d{1,15}$/.test(id), "게시글 번호가 올바르지 않습니다");
  const rawPost = await one(
    `select bp.id, bp.category, bp.title, bp.content, bp.pinned, bp.resolved,
            (extract(epoch from bp.created_at)*1000)::bigint created,
            coalesce(u.nickname, '작성자') author,
            u.role author_role,
            u.kakao_id author_kakao_id,
            (bp.user_id is not null and bp.user_id = $1) mine
     from board_posts bp
     left join users u on u.id = bp.user_id
     where bp.id = $2`,
    uid,
    id,
  );
  check(rawPost, "삭제되었거나 존재하지 않는 게시글입니다", 404);
  const post = shapeAuthor(rawPost);
  const rawReplies = await q(
    `select br.id, br.content,
            (extract(epoch from br.created_at)*1000)::bigint created,
            coalesce(u.nickname, '작성자') author,
            u.role author_role,
            u.kakao_id author_kakao_id,
            (br.user_id is not null and br.user_id = $1) mine
     from board_replies br
     left join users u on u.id = br.user_id
     where br.post_id = $2
     order by br.id asc`,
    uid,
    id,
  );
  post.replies = rawReplies.map(shapeAuthor);
  return json(post);
}

export async function handleBoardWrite({ req, method, kind, id, action, subId, session }) {
  if (kind !== "board") return null;
  const { uid } = session;
  check(uid, "로그인해 주세요", 401);

  const b = method === "DELETE" ? {} : await req.json();

  if (method === "POST" && !id) {
    check(validCat(b.category), "게시판 분류를 선택해 주세요.");
    check(
      b.category !== "notice" || isAdmin(session.user),
      "공지사항은 운영자만 작성할 수 있어요.",
      403,
    );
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
      const exists = await one("select id from board_posts where id=$1", id);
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
        "delete from board_replies where id=$1 and post_id=$2 and (user_id=$3 or $4) returning id",
        subId,
        id,
        uid,
        isAdmin(session.user),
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
          check(
            b.category !== "notice" || isAdmin(session.user),
            "공지사항은 운영자만 작성할 수 있어요.",
            403,
          ),
          b.category)
        : old.category;
    const nextTitle =
      b.title !== undefined
        ? (check(clean(b.title, 120), "제목을 입력해 주세요."), clean(b.title, 120))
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
      "delete from board_posts where id=$1 and (user_id=$2 or $3) returning id",
      id,
      uid,
      isAdmin(session.user),
    );
    check(del, "작성자만 삭제할 수 있습니다", 403);
    return json(true);
  }

  return null;
}
