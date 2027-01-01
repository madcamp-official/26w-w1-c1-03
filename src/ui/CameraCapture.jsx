import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";

// Store only the pending action. Never persist a photo, position or session token.
const key = "snowlog:camera-start";
export function markCamera(active) {
  try {
    if (active) sessionStorage.setItem(key, String(Date.now()));
    else sessionStorage.removeItem(key);
  } catch {
    /* Some in-app browsers disable storage. */
  }
}
export function pendingCamera() {
  try {
    const elapsed = Date.now() - Number(sessionStorage.getItem(key));
    return elapsed >= 0 && elapsed < 15 * 60 * 1000;
  } catch {
    return false;
  }
}

export default function CameraCapture({ onPhoto, onCancel }) {
  const video = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const element = video.current;
    let disposed = false,
      stream;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    const fail = () => {
      stop();
      if (!disposed)
        setError(
          "카메라를 열 수 없어요. 카카오톡 카메라 권한을 확인하거나 사진을 선택해 주세요. 외부 브라우저에서도 촬영할 수 있어요.",
        );
    };
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1600 },
            height: { ideal: 1200 },
          },
        });
        if (disposed) {
          stop();
          return;
        }
        element.srcObject = stream;
        await element.play();
      } catch {
        fail();
      }
    }
    start();
    const leave = () => {
      disposed = true;
      stop();
    };
    window.addEventListener("pagehide", leave);
    return () => {
      leave();
      window.removeEventListener("pagehide", leave);
      element.srcObject = null;
    };
  }, []);
  function capture() {
    const v = video.current;
    try {
      if (!v.videoWidth || v.readyState < 2) throw Error();
      const c = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
      c.width = Math.round(v.videoWidth * scale);
      c.height = Math.round(v.videoHeight * scale);
      c.getContext("2d").drawImage(v, 0, 0);
      const data = c.toDataURL("image/jpeg", 0.87);
      if (!data.startsWith("data:image/jpeg")) throw Error();
      onPhoto(data);
    } catch {
      v.srcObject?.getTracks().forEach((track) => track.stop());
      setError("촬영하지 못했어요. 다시 열거나 사진을 선택해 주세요.");
    }
  }
  return (
    <div className="camera-view">
      <video
        ref={video}
        autoPlay
        playsInline
        muted
        onPlaying={() => setReady(true)}
        aria-label="카메라 미리보기"
        hidden={!!error}
      />
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        !ready && (
          <p role="status">
            카메라를 여는 중이에요. 권한 요청을 허용해 주세요.
          </p>
        )
      )}
      <div className="pair">
        <button type="button" onClick={onCancel}>
          {error ? "사진 선택으로 돌아가기" : "취소"}
        </button>
        {!error && (
          <button
            type="button"
            className="primary"
            disabled={!ready}
            onClick={capture}
          >
            <Camera />
            촬영하기
          </button>
        )}
      </div>
    </div>
  );
}
