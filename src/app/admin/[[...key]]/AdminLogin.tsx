"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import "../../../ui/style.css";

type Me = { name?: string; admin?: boolean };

async function send(path: string, body: object) {
  const r = await fetch("/api" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error);
}

export default function AdminLogin({ addressKey }: { addressKey: string }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : {}))
      .then(setMe)
      .catch(() => setMe({}));
  }, []);

  async function run(path: string, body: object) {
    setBusy(true);
    setError("");
    try {
      await send(path, body);
      router.push("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "다시 시도해 주세요.");
      setBusy(false);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get("password");
    run("/admin/login", { password, key: addressKey });
  }

  return (
    <main className="login admin-login">
      <h2>관리자 로그인</h2>
      {!me ? (
        <p>확인 중…</p>
      ) : me.admin ? (
        <>
          <p>{me.name} 계정으로 로그인되어 있어요.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run("/logout", {});
            }}
          >
            <button className="secondary" disabled={busy}>
              로그아웃
            </button>
          </form>
        </>
      ) : (
        <form onSubmit={submit}>
          <input
            type="text"
            name="username"
            autoComplete="username"
            value="Snowlog 운영팀"
            aria-label="관리자 계정"
            readOnly
          />
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="비밀번호"
            aria-label="비밀번호"
            required
          />
          <button className="primary" disabled={busy}>
            {busy ? "확인 중…" : "로그인"}
          </button>
        </form>
      )}
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      <p>
        <Link href="/">첫 화면으로</Link>
      </p>
    </main>
  );
}
