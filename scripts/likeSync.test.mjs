import test from "node:test";
import assert from "node:assert/strict";
import { createLikeController } from "../src/ui/likeSync.mjs";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test("toggle: 짝수 연타(꺼짐→켜짐→꺼짐)가 디바운스 안에 끝나면 서버 요청 0회", async () => {
  const sent = [];
  const updates = [];
  const ctrl = createLikeController({
    initial: { liked: false, hearts: 3 },
    debounceMs: 30,
    send: async (liked) => {
      sent.push(liked);
      return { ok: true, liked, hearts: liked ? 4 : 3 };
    },
    onUpdate: (state) => updates.push(state),
  });

  ctrl.toggle();
  ctrl.toggle();
  assert.deepEqual(updates, [
    { liked: true, hearts: 4 },
    { liked: false, hearts: 3 },
  ]);

  await wait(60);
  assert.equal(sent.length, 0);
  assert.deepEqual(ctrl.getState().current, { liked: false, hearts: 3 });
});

test("toggle: 100회 광클해도 0ms 즉시 토글되고 서버 요청은 최종 1회만 전송", async () => {
  const sent = [];
  let serverHearts = 10;
  const ctrl = createLikeController({
    initial: { liked: false, hearts: 10 },
    debounceMs: 25,
    send: async (liked) => {
      sent.push(liked);
      serverHearts = liked ? 11 : 10;
      return { ok: true, liked, hearts: serverHearts };
    },
  });

  // 홀수 번(99회) 같은 틱(16ms 이내)에 연속 호출
  for (let i = 0; i < 99; i++) {
    ctrl.toggle();
  }
  assert.deepEqual(ctrl.getState().current, { liked: true, hearts: 11 });
  assert.equal(sent.length, 0);

  await wait(60);
  assert.deepEqual(sent, [true]);
  assert.deepEqual(ctrl.getState().confirmed, { liked: true, hearts: 11 });
});

test("연타 도중 1차 요청 성공 후 2차 요청 실패 시 1차 서버 확정 상태로 정확히 롤백", async () => {
  let resolveFirst;
  let callCount = 0;
  const errors = [];
  const ctrl = createLikeController({
    initial: { liked: false, hearts: 3 },
    debounceMs: 15,
    send: (liked) => {
      callCount++;
      if (callCount === 1) {
        return new Promise((resolve) => {
          resolveFirst = () => resolve({ ok: true, liked, hearts: 4 });
        });
      }
      return Promise.reject(new Error("네트워크 오류"));
    },
    onError: (e) => errors.push(e.message),
  });

  // 1차 클릭 -> 디바운스 후 1차 요청 전송 중
  ctrl.toggle();
  await wait(30);
  assert.equal(callCount, 1);

  // 1차 요청 진행 중에 2차 클릭(취소)
  ctrl.toggle();
  assert.deepEqual(ctrl.getState().current, { liked: false, hearts: 3 });

  // 1차 요청이 성공(liked: true, hearts: 4)하고, 이어서 2차 요청이 실패함
  resolveFirst();
  await wait(50);

  assert.equal(callCount, 2);
  assert.deepEqual(errors, ["네트워크 오류"]);
  // 서버에는 1차 성공 결과(true, 4)가 저장되어 있으므로 false/3이 아니라 true/4로 롤백되어야 함
  assert.deepEqual(ctrl.getState().current, { liked: true, hearts: 4 });
  assert.deepEqual(ctrl.getState().confirmed, { liked: true, hearts: 4 });
});

test("모달 열자마자 좋아요 클릭 후 지연된 초기 GET 응답이 좋아요를 덮어쓰지 않음", async () => {
  const ctrl = createLikeController({
    initial: { liked: false, hearts: 3 },
    debounceMs: 40,
    send: async (liked) => ({ ok: true, liked, hearts: liked ? 4 : 3 }),
  });

  // 모달 프리뷰에서 즉시 클릭
  ctrl.toggle();
  assert.deepEqual(ctrl.getState().current, { liked: true, hearts: 4 });

  // 10ms 뒤 예전 상태의 초기 GET 응답 도착
  const mergedDuringDebounce = ctrl.mergeServerPost(
    { id: 127, name: "눈사람", liked: false, hearts: 3, comments: [{ id: 1 }] },
    { isInitial: true },
  );
  assert.equal(mergedDuringDebounce.liked, true);
  assert.equal(mergedDuringDebounce.hearts, 4);
  assert.equal(mergedDuringDebounce.comments.length, 1);

  // POST 완료 후에도 뒤늦은 초기 GET은 POST 결과를 덮어쓰지 않음
  await wait(70);
  const mergedLateInitial = ctrl.mergeServerPost(
    { id: 127, name: "눈사람", liked: false, hearts: 3 },
    { isInitial: true },
  );
  assert.equal(mergedLateInitial.liked, true);
  assert.equal(mergedLateInitial.hearts, 4);

  // 이후 댓글 작성 등으로 새로 불러온 GET(isInitial: false)은 최신 서버 카운트 반영
  const mergedReload = ctrl.mergeServerPost(
    { id: 127, name: "눈사람", liked: true, hearts: 7 },
    { isInitial: false },
  );
  assert.equal(mergedReload.liked, true);
  assert.equal(mergedReload.hearts, 7);
});

test("디바운스 대기 중 모달 닫기(dispose) 시 keepalive로 즉시 저장", async () => {
  const calls = [];
  const ctrl = createLikeController({
    initial: { liked: false, hearts: 5 },
    debounceMs: 200,
    send: async (liked, opts) => {
      calls.push({ liked, keepalive: Boolean(opts?.keepalive) });
      return { ok: true, liked, hearts: 6 };
    },
  });

  ctrl.toggle();
  assert.equal(calls.length, 0);

  // 200ms 전에 모달을 닫음
  ctrl.dispose();
  await wait(10);

  assert.deepEqual(calls, [{ liked: true, keepalive: true }]);
});
