import React, { useState } from "react";
import Art from "./Art";
import { Logo } from "./Photo";
import { summer } from "./season";
import { toast } from "./toast";

export default function LoginModal({
  me,
  resumed = false,
  initialMode = "login",
  onSuccess,
}) {
  const isGuest = Boolean(me?.guest);
  const [mode, setMode] = useState(
    isGuest && initialMode === "register" ? "register" : initialMode,
  );
  const [username, setUsername] = useState("");
  const [nickname, setNickname] = useState(isGuest ? me?.name || "" : "");
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submitLocal(e) {
    e.preventDefault();
    setErr("");
    if (mode === "register" && password !== confirmPw) {
      setErr("비밀번호 확인이 일치하지 않아요.");
      return;
    }
    setBusy(true);
    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const body =
        mode === "register"
          ? { username, nickname, password }
          : { username, password };
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        throw new Error(data.error || "요청을 처리하지 못했어요.");
      }
      toast(
        mode === "register"
          ? data.upgraded
            ? "게스트 기록을 그대로 이어받아 정식 계정을 만들었어요!"
            : `${data.name}님, 환영해요!`
          : `${data.name}님, 다시 오셨군요!`,
        "ok",
      );
      onSuccess?.();
    } catch (e2) {
      setErr(e2?.message || "로그인에 실패했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <Art i={0} text />
      <h2>
        <Logo />
        {mode === "register"
          ? isGuest
            ? "정식 계정으로 전환"
            : "회원가입"
          : "로그인"}
      </h2>
      {resumed && (
        <p>
          촬영 중 로그인 연결이 끊겼어요. 다시 로그인하면 등록창으로 돌아갑니다.
        </p>
      )}
      {isGuest && (
        <p className="login-upgrade-note">
          지금 게스트로 남긴 눈사람·방문 도장·좋아요 기록이 회원가입 또는 카카오
          로그인 시 새 계정으로 그대로 이어져요!
        </p>
      )}

      <div className="login-tabs" role="tablist" aria-label="로그인 방식">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          className={mode === "login" ? "selected" : ""}
          onClick={() => {
            setMode("login");
            setErr("");
          }}
        >
          로그인
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          className={mode === "register" ? "selected" : ""}
          onClick={() => {
            setMode("register");
            setErr("");
          }}
        >
          {isGuest ? "기록 저장·가입" : "회원가입"}
        </button>
      </div>

      <form className="local-auth-form" onSubmit={submitLocal}>
        <input
          name="username"
          autoComplete="username"
          maxLength={20}
          placeholder="아이디 (영문 소문자·숫자·_ 3~20자)"
          aria-label="아이디"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        {mode === "register" && (
          <input
            name="nickname"
            maxLength={20}
            placeholder="닉네임 (비워두면 아이디 사용)"
            aria-label="닉네임"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
          />
        )}
        <input
          type="password"
          name="password"
          autoComplete={
            mode === "register" ? "new-password" : "current-password"
          }
          minLength={6}
          maxLength={72}
          placeholder={
            mode === "register" ? "비밀번호 (6자 이상)" : "비밀번호"
          }
          aria-label="비밀번호"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {mode === "register" && (
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            minLength={6}
            maxLength={72}
            placeholder="비밀번호 확인"
            aria-label="비밀번호 확인"
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            required
          />
        )}
        {err && (
          <p className="login-error" role="alert">
            {err}
          </p>
        )}
        <button type="submit" className="primary" disabled={busy}>
          {busy
            ? "처리 중…"
            : mode === "register"
              ? isGuest
                ? "기록 이어받고 가입하기"
                : "회원가입하고 시작하기"
              : "아이디로 로그인"}
        </button>
      </form>

      {me?.kakao && (
        <>
          <div className="login-divider" aria-hidden="true">
            <span>또는</span>
          </div>
          <form action="/api/auth/kakao">
            <button className="yellow">
              {isGuest ? "카카오로 기록 이어받기" : "카카오로 시작하기"}
            </button>
          </form>
        </>
      )}

      {!isGuest && mode === "login" && (
        <>
          <div className="login-divider" aria-hidden="true">
            <span>가입 없이 체험</span>
          </div>
          <form action="/api/guest" method="POST" className="guest-form">
            <input
              type="hidden"
              name="season"
              value={summer() ? "summer" : "winter"}
            />
            <input
              name="nickname"
              maxLength={20}
              placeholder="게스트 닉네임 (비워두면 자동 생성)"
              aria-label="게스트 닉네임"
            />
            <button className="secondary">게스트로 바로 시작</button>
            <p className="guest-hint">
              게스트로 올린 기록도 나중에 회원가입·카카오 로그인으로 이어받을 수
              있어요.
            </p>
          </form>
        </>
      )}
    </div>
  );
}
