import { Melt, useForecast, summary } from "./Melt";
import SnowPhoto from "./Photo";
import React, { useEffect, useState, useEffectEvent } from "react";
import { Heart, Share2 } from "lucide-react";
import { api, Picture, Badge, read, date, notify } from "./main";
import SnowMap from "./Map";
async function share(p, estimate) {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1600;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fffbf2";
  ctx.fillRect(0, 0, 900, 1600);
  ctx.strokeStyle = "#1b1a1c";
  ctx.lineWidth = 8;
  ctx.strokeRect(34, 34, 832, 1532);
  const write = (s, y, size, color = "#1b1a1c") => {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px sans-serif";
    ctx.fillText(s, 68, y, 764);
  };
  const logo = new Image();
  logo.src = "/logo.svg";
  await logo.decode();
  ctx.drawImage(logo, 64, 62, 312, 90);
  ctx.fillStyle = "#596068";
  ctx.font = "bold 32px sans-serif";
  ctx.fillText("동네 눈사람 도감", 400, 124, 432);
  if (p.image || p.sample != null) {
    const img = new Image();
    const svg = p.image
      ? null
      : document.querySelector("article .cover svg").cloneNode(true);
    // 그림으로 바꾼 SVG는 바깥 파일을 읽지 못하므로 캐릭터를 안에 넣습니다.
    const figure = svg?.querySelector("image");
    if (figure)
      figure.setAttribute(
        "href",
        "data:image/svg+xml;charset=utf-8," +
          encodeURIComponent(
            await (await fetch(figure.getAttribute("href"))).text(),
          ),
      );
    img.src = p.image
      ? "/api/photo/posts/" + p.id
      : "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(
          svg.outerHTML
            .replace(
              "<svg",
              '<svg xmlns="http://www.w3.org/2000/svg" height="320"',
            )
            .replace('width="100%"', 'width="480"'),
        );
    await img.decode();
    const scale = Math.min(780 / img.width, 840 / img.height);
    ctx.drawImage(
      img,
      (900 - img.width * scale) / 2,
      620 - (img.height * scale) / 2,
      img.width * scale,
      img.height * scale,
    );
  } else write("Instagram · " + p.name, 600, 48);
  write(p.name, 1120, 68, "#1b1a1c");
  write(p.area, 1215, 42, "#596068");
  write(p.status + " · " + estimate, 1320, 44, "#f2703d");
  write(location.href, 1500, 26, "#7b8088");
  const file = new File(
    [await new Promise((r) => canvas.toBlob(r))],
    "snow.png",
    { type: "image/png" },
  );
  if (navigator.canShare?.({ files: [file] }))
    return navigator.share({
      files: [file],
      url: location.href,
      title: p.name,
    });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export default function Detail({ id, me, close, login, edit }) {
  const [p, set] = useState(),
    [body, type] = useState(""),
    [rev, reload] = useState(0);
  const path = "/posts/" + id;
  const dismiss = useEffectEvent(close);
  useEffect(() => {
    let live = true;
    api(path)
      .then((p) => live && set(p))
      .catch((e) => {
        notify(e);
        dismiss();
      });
    return () => {
      live = false;
    };
  }, [rev, path, id]);
  const forecast = useForecast(id, rev),
    estimate = summary(forecast);
  if (!p) return <p>불러오는 중…</p>;
  async function act(action, data) {
    if (!me.name) return login();
    try {
      await api(path + "/" + action, data);
      if (action === "comment") type("");
      reload((x) => x + 1);
    } catch (e) {
      notify(e);
    }
  }
  return (
    <>
      <h2>{p.name}</h2>
      <div className="cover">
        <Picture p={p} detail />
        <Badge p={p} />
      </div>
      <p className="intro">{p.intro}</p>
      <small>
        {p.nickname} · {p.maker === "made" ? "직접 만듦" : "발견함"} ·{" "}
        {p.visibility === "exact" ? "정확한 위치" : "대략적 위치"} · 등록{" "}
        {date(p.created)}
        <br />
        촬영 {date(p.taken)} · {p.area} · {p.gps ? "GPS" : "직접 지정"}
      </small>
      <Melt f={forecast} />
      <div className="line actions">
        <button
          aria-label={"좋아요 " + p.hearts + "개"}
          aria-pressed={!!p.liked}
          onClick={() => act("like", { liked: !p.liked })}
        >
          <Heart className={p.liked ? "liked" : ""} />
          {p.hearts}
        </button>
        <button
          onClick={() =>
            share(p, estimate).catch(
              (e) => e.name !== "AbortError" && notify(e),
            )
          }
        >
          <Share2 />
          공유 이미지
        </button>
        {p.mine && (
          <>
            <button onClick={() => edit(p)}>수정</button>
            <button
              onClick={async () => {
                if (confirm("게시물과 기록을 삭제할까요?")) {
                  await api(path, {}, "DELETE");
                  close();
                }
              }}
            >
              삭제
            </button>
          </>
        )}
      </div>
      <SnowMap pos={[p.lat, p.lng]} mark={p} />
      <h3>변화 기록</h3>
      <p>
        {date(p.taken)} · {p.size}cm · {p.shape}
      </p>
      {p.history.map((h) => (
        <p key={h.id}>
          {date(h.created)} · {h.status} · 직전 예상 {h.estimate}
          {h.image && (
            <SnowPhoto alt="상태 기록" src={"/api/photo/history/" + h.id} />
          )}
        </p>
      ))}
      {p.mine && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.target),
              photo = f.get("photo");
            await act("history", {
              status: f.get("status"),
              estimate,
              photo: photo.size ? await read(photo) : null,
            });
          }}
        >
          <select name="status" defaultValue={p.status}>
            <option>생존 중</option>
            <option>녹는 중</option>
            <option>사라짐</option>
          </select>
          <input name="photo" type="file" accept="image/*" />
          <button className="soft">상태 기록하기</button>
        </form>
      )}
      <h3>댓글 {p.replies}</h3>
      {p.comments.map((c) => (
        <p className="comment" key={c.id}>
          <b>{c.nickname}</b> {c.body}
        </p>
      ))}
      <form
        className="line"
        onSubmit={(e) => {
          e.preventDefault();
          act("comment", { body });
        }}
      >
        <input
          required
          maxLength="300"
          placeholder="댓글을 남겨보세요"
          value={body}
          onChange={(e) => type(e.target.value)}
        />
        <button className="primary">등록</button>
      </form>
    </>
  );
}
