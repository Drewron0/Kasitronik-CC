import type { DevicePosition } from "./interfaces/device-position.interface";

/** Reads the browser's current position; rejects with a message ready to show under the button. */
export function getDevicePosition(): Promise<DevicePosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error("Browser tidak mendukung lokasi. Pilih titik secara manual.")); return; }
    navigator.geolocation.getCurrentPosition(
      position => resolve({ coordinates: { latitude: position.coords.latitude, longitude: position.coords.longitude }, accuracy: position.coords.accuracy }),
      () => reject(new Error("Lokasi tidak dapat diakses. Izinkan akses lokasi atau cari alamat dan pilih titik di peta.")),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  });
}
