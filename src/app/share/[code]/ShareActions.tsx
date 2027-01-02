"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Props = {
  code: string;
  postId: number;
  name: string;
  subtitle: string;
  brand: string;
  isSummer: boolean;
  accent: string;
  imgSrc: string;
  downloadSrc: string;
  downloadName: string;
  viaInstagram?: boolean;
};

function isKakaoInApp() {
  if (typeof navigator === "undefined") return false;
  return /KAKAOTALK/i.test(navigator.userAgent || "");
}

function isMobileDevice() {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
}

export default function ShareActions({
  code,
  postId,
  name,
  subtitle,
  brand,
  isSummer,
  accent,
  imgSrc,
  downloadSrc,
  downloadName,
  viaInstagram = false,
}: Props) {
  const [readyFile, setReadyFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(
    viaInstagram
      ? "외부 브라우저로 열렸어요! 아래 버튼으로 인스타그램 스토리·DM에 바로 보내세요."
      : "",
  );

  // 버튼 클릭 시 사용자 제스처를 유지한 채 navigator.share({ files })를 즉시 호출할 수 있도록 이미지를 미리 준비합니다.
  useEffect(() => {
    let alive = true;
    fetch(imgSrc)
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (!alive || !blob) return;
        const type = blob.type || "image/jpeg";
        const ext = type.includes("png") ? "png" : "jpg";
        const file = new File([blob], `${brand.toLowerCase()}-${code}.${ext}`, {
          type,
        });
        setReadyFile(file);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [imgSrc, brand, code]);

  async function shareToInstagram() {
    setBusy(true);
    setStatus("");
    try {
      // 1. 카톡 인앱 브라우저는 파일 공유를 막으므로 크롬/사파리 외부 브라우저로 바로 전환
      if (isKakaoInApp()) {
        const target = `${window.location.origin}/share/${code}?via=ig`;
        setStatus("외부 브라우저(크롬·사파리)로 여는 중…");
        window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(target)}`;
        return;
      }

      // 2. Chrome(안드로이드) · Safari(iOS) 등: 실제 폴라로이드 이미지 파일로 OS 공유 시트 열기
      //    -> 인스타그램 '스토리' / '채팅(DM)' / '피드' 선택 시 이미지가 바로 전달됩니다.
      let file = readyFile;
      if (!file) {
        const res = await fetch(imgSrc);
        if (res.ok) {
          const blob = await res.blob();
          const type = blob.type || "image/jpeg";
          const ext = type.includes("png") ? "png" : "jpg";
          file = new File([blob], `${brand.toLowerCase()}-${code}.${ext}`, {
            type,
          });
          setReadyFile(file);
        }
      }

      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }

      // 3. 파일 공유 미지원 모바일 브라우저: 링크 공유 시트라도 열어 DM 전송 지원
      if (isMobileDevice() && navigator.share) {
        await navigator.share({
          title: `${name} · ${brand}`,
          text: subtitle,
          url: window.location.origin + `/share/${code}`,
        });
        return;
      }

      // 4. PC / 데스크톱: 클립보드 이미지 복사 또는 저장 안내
      if (file && navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
        try {
          const img = await createImageBitmap(file);
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          canvas.getContext("2d")?.drawImage(img, 0, 0);
          img.close();
          const pngBlob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), "image/png"),
          );
          if (pngBlob) {
            await navigator.clipboard.write([
              new ClipboardItem({ "image/png": pngBlob }),
            ]);
            setStatus(
              "폴라로이드 이미지를 복사했어요! 인스타그램 DM 창에 붙여넣기(Ctrl+V)하세요.",
            );
            return;
          }
        } catch {
          // fall through to download
        }
      }

      const a = document.createElement("a");
      a.href = downloadSrc;
      a.download = downloadName;
      a.click();
      setStatus(
        "폴라로이드 사진을 저장했어요! 인스타그램 스토리나 DM에서 사진첩을 열어 올려보세요.",
      );
    } catch (e: unknown) {
      if ((e as { name?: string })?.name !== "AbortError") {
        setStatus(
          "공유 시트를 열지 못했어요. 아래 ‘사진 저장하기’ 후 인스타그램에서 올려주세요.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <button
        type="button"
        disabled={busy}
        onClick={shareToInstagram}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          width: "100%",
          padding: "13px 16px",
          background:
            "linear-gradient(135deg, #feda75 0%, #fa7e1e 28%, #d62976 62%, #962fbf 85%, #4f5bd5 100%)",
          color: "#ffffff",
          border: "2px solid #1b1a1c",
          borderRadius: 14,
          boxShadow: "0 3px 0 #1b1a1c",
          fontSize: 14.5,
          fontWeight: 800,
          cursor: busy ? "default" : "pointer",
          opacity: busy ? 0.65 : 1,
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
        인스타그램 스토리 · DM으로 보내기
      </button>

      {status && (
        <p
          role="status"
          style={{
            margin: 0,
            padding: "9px 12px",
            background: isSummer ? "#e3f7fa" : "#eef8fa",
            border: "1.5px solid #1b1a1c",
            borderRadius: 12,
            fontSize: 12.5,
            fontWeight: 700,
            color: "#1b1a1c",
            textAlign: "center",
            lineHeight: 1.45,
          }}
        >
          {status}
        </p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr",
          gap: 8,
        }}
      >
        <a
          href={downloadSrc}
          download={downloadName}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "12px 14px",
            background: accent,
            color: "#1b1a1c",
            border: "2px solid #1b1a1c",
            borderRadius: 14,
            boxShadow: "0 3px 0 #1b1a1c",
            fontSize: 14,
            fontWeight: 800,
            textDecoration: "none",
          }}
        >
          사진 저장하기
        </a>
        <Link
          href={`/post/${postId}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "12px 14px",
            background: isSummer ? "#fbe6b0" : "#ffe58a",
            color: "#1b1a1c",
            border: "2px solid #1b1a1c",
            borderRadius: 14,
            boxShadow: "0 3px 0 #1b1a1c",
            fontSize: 14,
            fontWeight: 800,
            textDecoration: "none",
          }}
        >
          {isSummer ? "모래성 보기" : "눈사람 보기"}
        </Link>
      </div>
    </div>
  );
}
