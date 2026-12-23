"use client";

import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import type { GeoPoint } from "@/lib/api";

const [restaurantLat, restaurantLng] = site.map.split(",").map(Number);
const round = (n: number) => Number(n.toFixed(6));

type Props = { value: GeoPoint | null; onChange: (p: GeoPoint | null) => void };

/** Место доставки. Геолокацию спрашиваем только после нажатия; если она недоступна, метку ставят вручную. */
export function LocationPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(value !== null);

  if (!open) {
    return (
      <div className="geo">
        <button type="button" className="btn ghost" onClick={() => setOpen(true)}>Указать место на карте</button>
        <p className="cart-note">Так курьер найдёт вас быстрее.</p>
      </div>
    );
  }
  return <PickerMap value={value} onChange={onChange} onClose={() => { onChange(null); setOpen(false); }} />;
}

function PickerMap({ value, onChange, onClose }: Props & { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const place = useRef<((p: GeoPoint, move?: boolean) => void) | null>(null);
  const initial = useRef(value);
  const [locating, setLocating] = useState(false);
  const [failed, setFailed] = useState(false);

  const locate = useCallback(() => {
    setLocating(true);
    setFailed(false);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        place.current?.({ lat: coords.latitude, lng: coords.longitude }, true);
      },
      () => { setLocating(false); setFailed(true); },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }, []);

  useEffect(() => {
    let alive = true;
    // Leaflet обращается к window, поэтому загружается только в браузере и только когда нужна карта
    import("leaflet").then(({ default: L }) => {
      if (!alive || !box.current) return;
      const start = initial.current;
      const m = L.map(box.current).setView(start ?? [restaurantLat, restaurantLng], start ? 17 : 14);
      map.current = m;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);

      let marker: Marker | null = null;
      const report = (lat: number, lng: number) => onChange({ lat: round(lat), lng: round(lng) });
      const put = (p: GeoPoint, move = false) => {
        if (marker) marker.setLatLng(p);
        else {
          marker = L.marker(p, { draggable: true, icon: L.divIcon({ className: "", html: '<div class="geo-pin"></div>', iconSize: [22, 22], iconAnchor: [11, 26] }) }).addTo(m);
          marker.on("dragend", () => { const at = marker!.getLatLng(); report(at.lat, at.lng); });
        }
        if (move) m.setView(p, 17);
        report(p.lat, p.lng);
      };
      place.current = put;
      m.on("click", (e) => put(e.latlng));
      if (start) put(start);
      else locate();
    });
    return () => {
      alive = false;
      place.current = null;
      map.current?.remove();
      map.current = null;
    };
  }, [locate, onChange]);

  const hint = locating
    ? "Определяем, где вы…"
    : value
      ? "Место отмечено. Если неточно, передвиньте метку."
      : failed
        ? "Не удалось определить место. Нажмите на карту, чтобы поставить метку."
        : "Нажмите на карту, чтобы поставить метку.";

  return (
    <div className="geo">
      <div ref={box} className="geo-map" role="application" aria-label="Карта: место доставки" />
      <p className="cart-note" role="status">{hint}</p>
      <div className="geo-actions">
        <button type="button" onClick={locate} disabled={locating}>Где я</button>
        <button type="button" onClick={onClose}>Без карты</button>
      </div>
    </div>
  );
}
