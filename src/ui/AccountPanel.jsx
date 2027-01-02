import React, { useState } from "react";
import { Settings, ShieldAlert, KeyRound, Trash2, Check } from "lucide-react";
import { api, notify } from "./main";
import { toast } from "./toast";

export default function AccountPanel({
  me,
  onUpdated,
  onWithdrawn,
  onOpenReports,
}) {
  const [open, setOpen] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(null);
  const nickname = nicknameDraft ?? (me.name || "");
  const [savingNick, setSavingNick] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawInput, setWithdrawInput] = useState("");
  const [withdrawArmed, setWithdrawArmed] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  const accountLabel = me.admin
    ? `매니저 계정${me.username ? ` (@${me.username})` : ""}`
    : me.guest
      ? "게스트 계정"
      : me.hasPassword
        ? `일반 계정${me.username ? ` (@${me.username})` : ""}`
        : "카카오 계정";

  async function saveNickname(e) {
    e.preventDefault();
    const next = nickname.trim();
    if (next.length < 2 || next.length > 20) {
      return toast("닉네임은 2~20자로 입력해 주세요.", "error");
    }
    if (next === me.name) {
      return toast("현재와 같은 닉네임이에요.", "info");
    }
    setSavingNick(true);
    try {
      await api("/me", { nickname: next }, "PATCH");
      setNicknameDraft(null);
      toast("닉네임을 변경했어요!", "ok");
      onUpdated();
    } catch (err) {
      notify(err);
    } finally {
      setSavingNick(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    if (newPassword.length < 6) {
      return toast("새 비밀번호는 6자 이상으로 입력해 주세요.", "error");
    }
    if (newPassword !== confirmPassword) {
      return toast("새 비밀번호 확인이 일치하지 않아요.", "error");
    }
    setSavingPw(true);
    try {
      await api("/me/password", { currentPassword, newPassword }, "POST");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwOpen(false);
      toast("비밀번호를 변경했어요!", "ok");
    } catch (err) {
      notify(err);
    } finally {
      setSavingPw(false);
    }
  }

  async function submitWithdraw(e) {
    e.preventDefault();
    if (!withdrawArmed) {
      setWithdrawArmed(true);
      return;
    }
    setWithdrawing(true);
    try {
      const payload = me.hasPassword
        ? { password: withdrawInput }
        : { confirm: withdrawInput.trim() };
      await api("/me", payload, "DELETE");
      toast("회원 탈퇴가 완료되었어요.", "ok");
      onWithdrawn();
    } catch (err) {
      setWithdrawArmed(false);
      notify(err);
    } finally {
      setWithdrawing(false);
    }
  }

  return (
    <section className="account-panel" aria-label="계정 및 관리 설정">
      <div className="account-bar">
        <button
          type="button"
          className={"account-toggle" + (open ? " open" : "")}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <Settings />
          <span>계정 설정</span>
          <small className="account-kind">{accountLabel}</small>
        </button>
        {me.admin && (
          <button
            type="button"
            className="reports-open-btn"
            onClick={onOpenReports}
          >
            <ShieldAlert />
            <span>신고 관리</span>
            {me.openReports > 0 && (
              <em className="reports-count">{me.openReports}</em>
            )}
          </button>
        )}
      </div>

      {open && (
        <div className="account-body">
          <form className="account-row" onSubmit={saveNickname}>
            <label htmlFor="acc-nick">닉네임 변경</label>
            <div className="account-inline">
              <input
                id="acc-nick"
                type="text"
                minLength={2}
                maxLength={20}
                required
                value={nickname}
                onChange={(e) => setNicknameDraft(e.target.value)}
                placeholder="새 닉네임 (2~20자)"
              />
              <button type="submit" className="primary" disabled={savingNick}>
                <Check />
                {savingNick ? "저장 중…" : "변경"}
              </button>
            </div>
          </form>

          {me.hasPassword && (
            <div className="account-row">
              <button
                type="button"
                className="account-sub-toggle"
                aria-expanded={pwOpen}
                onClick={() => setPwOpen((v) => !v)}
              >
                <KeyRound />
                비밀번호 변경 {pwOpen ? "접기" : "열기"}
              </button>
              {pwOpen && (
                <form className="account-sub-form" onSubmit={savePassword}>
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    placeholder="현재 비밀번호"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    maxLength={72}
                    placeholder="새 비밀번호 (6자 이상)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    maxLength={72}
                    placeholder="새 비밀번호 다시 입력"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="primary"
                    disabled={savingPw}
                  >
                    {savingPw ? "변경 중…" : "비밀번호 저장"}
                  </button>
                </form>
              )}
            </div>
          )}

          {!me.admin && (
            <div className="account-row danger-zone">
              <button
                type="button"
                className="account-sub-toggle danger-link"
                aria-expanded={withdrawOpen}
                onClick={() => setWithdrawOpen((v) => !v)}
              >
                <Trash2 />
                회원 탈퇴 {withdrawOpen ? "닫기" : ""}
              </button>
              {withdrawOpen && (
                <form className="account-sub-form" onSubmit={submitWithdraw}>
                  <p className="withdraw-warn">
                    탈퇴하면 등록한 게시물, 댓글, 방문 도장, 좋아요가 모두
                    삭제되며 복구할 수 없어요.
                  </p>
                  <input
                    type={me.hasPassword ? "password" : "text"}
                    required
                    autoComplete={me.hasPassword ? "current-password" : "off"}
                    placeholder={
                      me.hasPassword
                        ? "확인을 위해 현재 비밀번호 입력"
                        : "확인을 위해 ‘탈퇴’ 입력"
                    }
                    value={withdrawInput}
                    onChange={(e) => {
                      setWithdrawArmed(false);
                      setWithdrawInput(e.target.value);
                    }}
                  />
                  {withdrawArmed ? (
                    <div className="confirm-btns">
                      <button
                        type="submit"
                        className="danger"
                        disabled={withdrawing}
                      >
                        {withdrawing ? "처리 중…" : "최종 탈퇴 확인"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setWithdrawArmed(false)}
                      >
                        취소
                      </button>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      className="danger"
                      disabled={withdrawing}
                    >
                      계정 영구 삭제
                    </button>
                  )}
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
