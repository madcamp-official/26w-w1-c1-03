export function locate() {
  return new Promise((resolve, reject) => {
    const unavailable = () =>
      reject(
        new Error("현재 위치를 확인할 수 없어요. 지도에서 선택해 주세요."),
      );
    if (!navigator.geolocation) return unavailable();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve([coords.latitude, coords.longitude]),
      unavailable,
      { timeout: 6000, enableHighAccuracy: false, maximumAge: 60000 },
    );
  });
}
