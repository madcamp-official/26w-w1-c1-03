/**
 * 좋아요(Like) 0ms 낙관적 업데이트 + 디바운스·직렬화 동기화 컨트롤러
 *
 * 해결하는 연타/동시성 버그:
 * 1. 한 프레임(16ms) 이내 초고속 연타: React 클로저가 아닌 내부 current 상태를 기준으로 토글
 * 2. 광클/연타 시 429(분당 60회) 제한: 180ms 디바운스 + 최종 상태가 서버 확정값과 같으면 요청 생략
 * 3. 연타 도중 뒤쪽 요청 실패 시 오롤백: 매 성공 응답마다 서버 확정 상태(confirmed)를 즉시 갱신
 * 4. 모달 열자마자 클릭 시 초기 GET 덮어쓰기: mergeServerPost()로 낙관적/확정 상태 보호
 * 5. 디바운스 대기 중 모달 닫기/이탈 시 유실: dispose()/flushNow(true)로 keepalive 즉시 전송
 */
export function createLikeController({
  initial = null,
  debounceMs = 180,
  send,
  onUpdate,
  onError,
}) {
  let confirmed = initial
    ? { liked: Boolean(initial.liked), hearts: Math.max(0, Number(initial.hearts) || 0) }
    : { liked: false, hearts: 0 };
  let current = { ...confirmed };
  let confirmedByPost = false;
  let desired = null;
  let timer = null;
  let syncing = false;
  let disposed = false;

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function scheduleDebounce() {
    clearTimer();
    if (disposed) {
      void flush(true);
      return;
    }
    if (debounceMs <= 0) {
      void flush(false);
      return;
    }
    timer = setTimeout(() => {
      timer = null;
      void flush(false);
    }, debounceMs);
  }

  function emit(meta) {
    onUpdate?.({ ...current }, { ...meta, disposed });
  }

  async function flush(keepalive = false) {
    if (syncing) return;
    clearTimer();
    if (desired === null) return;
    if (desired === confirmed.liked) {
      desired = null;
      current = { ...confirmed };
      emit({ optimistic: false, burst: false, fromServer: false });
      return;
    }

    syncing = true;
    const target = desired;
    desired = null;

    try {
      const res = await send(target, { keepalive });
      const serverLiked =
        res && typeof res.liked === "boolean" ? res.liked : target;
      const serverHearts =
        res && typeof res.hearts === "number"
          ? Math.max(0, res.hearts)
          : Math.max(
              0,
              confirmed.hearts +
                (serverLiked === confirmed.liked ? 0 : serverLiked ? 1 : -1),
            );
      confirmed = { liked: serverLiked, hearts: serverHearts };
      confirmedByPost = true;

      if (desired === null || desired === confirmed.liked) {
        desired = null;
        current = { ...confirmed };
        emit({ optimistic: false, burst: false, fromServer: true });
      }
    } catch (err) {
      desired = null;
      clearTimer();
      current = { ...confirmed };
      emit({ optimistic: false, burst: false, rollback: true });
      if (!disposed) onError?.(err);
    } finally {
      syncing = false;
      if (desired !== null) {
        if (desired === confirmed.liked) {
          desired = null;
          current = { ...confirmed };
          emit({ optimistic: false, burst: false, fromServer: true });
        } else if (disposed) {
          void flush(true);
        } else {
          scheduleDebounce();
        }
      }
    }
  }

  return {
    toggle() {
      const nextLiked = !current.liked;
      const nextHearts =
        !syncing && nextLiked === confirmed.liked
          ? confirmed.hearts
          : Math.max(0, current.hearts + (nextLiked ? 1 : -1));
      current = { liked: nextLiked, hearts: nextHearts };
      emit({ optimistic: true, burst: nextLiked });

      if (!syncing && nextLiked === confirmed.liked) {
        // 원래 서버 상태로 돌아왔으므로 대기 중이던 요청을 취소합니다(0 HTTP 요청).
        desired = null;
        clearTimer();
        return { ...current };
      }

      desired = nextLiked;
      if (!syncing) {
        scheduleDebounce();
      }
      return { ...current };
    },

    mergeServerPost(serverPost, { isInitial = false } = {}) {
      if (!serverPost) return serverPost;
      const serverLiked = Boolean(serverPost.liked);
      const serverHearts = Math.max(0, Number(serverPost.hearts) || 0);
      const busy = syncing || timer !== null || desired !== null;

      if (!busy && (!isInitial || !confirmedByPost)) {
        confirmed = { liked: serverLiked, hearts: serverHearts };
        current = { ...confirmed };
        return serverPost;
      }

      return {
        ...serverPost,
        liked: current.liked,
        hearts: current.hearts,
      };
    },

    flushNow(keepalive = true) {
      if (desired !== null && !syncing) {
        void flush(keepalive);
      }
    },

    dispose() {
      disposed = true;
      clearTimer();
      if (desired !== null && desired !== confirmed.liked && !syncing) {
        void flush(true);
      }
    },

    getState() {
      return {
        current: { ...current },
        confirmed: { ...confirmed },
        syncing,
        hasPending: desired !== null || timer !== null,
      };
    },
  };
}
