"use client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { metric } from "./parcelProjection";
import { useEffect, useRef, useState } from "react";
import type { Parcel, XY } from "./plotGeometry";
import { roofFaces } from "./plotRoof";
import css from "./ParcelFinder.module.css";

function geo(p: XY): L.LatLngTuple {
  const [lng, lat] = metric.forward(p);
  return [lat, lng];
}
export type MapTarget = { point: XY; zoom: number } | { bounds: XY[][] };
type Props = {
  parcel: Parcel | null;
  target: MapTarget | null;
  preview?: { model: { slug: string }; rect: XY[] };
  onPick: (lat: number, lng: number, point: XY) => void;
};
export default function ParcelMap({ parcel, target, preview, onPick }: Props) {
  const node = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const handler = useRef(onPick);
  const [warning, warn] = useState(false);
  useEffect(() => {
    handler.current = onPick;
  }, [onPick]);
  useEffect(() => {
    const el = node.current!;
    const m = L.map(el, {
      scrollWheelZoom: true,
      doubleClickZoom: false,
      attributionControl: false,
      maxZoom: 20,
      minZoom: 6,
    }).setView([52.35348, 21.10821], 18);
    map.current = m;
    L.control.attribution({ prefix: false }).addTo(m);
    const photos = L.tileLayer(
      "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMTS/StandardResolution?service=WMTS&request=GetTile&version=1.0.0&layer=ORTOFOTOMAPA&style=default&format=image/jpeg&tilematrixset=EPSG:3857&tilematrix=EPSG:3857:{z}&tilerow={y}&tilecol={x}",
      { maxNativeZoom: 19, maxZoom: 20, attribution: "Ortofotomapa © GUGiK" },
    ).addTo(m);
    const streets = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxNativeZoom: 19,
        maxZoom: 20,
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    );
    const bounds = L.tileLayer
      .wms(
        "https://integracja.gugik.gov.pl/cgi-bin/KrajowaIntegracjaEwidencjiGruntow",
        {
          layers: "dzialki,numery_dzialek",
          format: "image/png",
          transparent: true,
          tileSize: 512,
          minZoom: 16,
          maxZoom: 20,
          zIndex: 4,
          attribution: "KIEG · GUGiK",
        },
      )
      .addTo(m);
    L.control
      .layers(
        { "Zdjęcia lotnicze": photos, Ulice: streets },
        { "Granice działek": bounds },
        { position: "topright" },
      )
      .addTo(m);
    L.control.scale({ imperial: false }).addTo(m);
    m.zoomControl
      .getContainer()
      ?.querySelectorAll("a")
      .forEach((a, i) => {
        a.title = i ? "Oddal" : "Przybliż";
        a.setAttribute("aria-label", a.title);
      });
    const toggle = el.querySelector(".leaflet-control-layers-toggle");
    toggle?.setAttribute("aria-label", "Warstwy mapy");
    photos.on("tileerror", () => {
      if (m.hasLayer(photos)) {
        m.removeLayer(photos);
        streets.addTo(m);
      }
    });
    streets.on("tileerror", () => warn(true));
    streets.on("tileload", () => warn(false));
    photos.on("tileload", () => warn(false));
    m.on("click", ({ latlng, originalEvent }) => {
      // The first click already requested this parcel.
      if (originalEvent.detail > 1) return;
      handler.current(
        latlng.lat,
        latlng.lng,
        metric.inverse([latlng.lng, latlng.lat]),
      );
    });
    // Keep the tiles under the pointer when the results panel changes height.
    const observer = new ResizeObserver(() => m.invalidateSize({ pan: false }));
    observer.observe(el);
    return () => {
      observer.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    if (!target) return;
    const m = map.current!;
    if ("bounds" in target) {
      m.invalidateSize({ pan: false });
      m.fitBounds(
        L.latLngBounds(target.bounds.flatMap((ring) => ring.map(geo))),
        {
          padding: [36, 36],
          maxZoom: 20,
          animate: false,
        },
      );
      return;
    }
    m.setView(target.point, target.zoom, { animate: false });
    const marker = L.circleMarker(target.point, {
      radius: 6,
      color: "#fff",
      fillColor: "#103e38",
      fillOpacity: 1,
      interactive: false,
    }).addTo(m);
    return () => {
      marker.remove();
    };
  }, [target]);
  useEffect(() => {
    if (!parcel) return;
    const area = L.polygon(
      parcel.rings.map((r) => r.map(geo)),
      { weight: 3, color: "#ffda72", fillOpacity: 0.09, interactive: false },
    ).addTo(map.current!);
    return () => {
      area.remove();
    };
  }, [parcel]);
  useEffect(() => {
    if (!preview) return;
    const { rect, model } = preview;
    const layer = L.layerGroup().addTo(map.current!);
    L.polygon(rect.map(geo), {
      color: "#fff",
      weight: 1.8,
      fillColor: "#103e38",
      fillOpacity: 0.17,
      dashArray: "5 5",
      interactive: false,
    }).addTo(layer);
    for (const { ring, color } of roofFaces(rect, model.slug)) {
      L.polygon(ring.map(geo), {
        color: "#fff",
        weight: 1.4,
        fillColor: color,
        fillOpacity: 1,
        interactive: false,
        className: css.roof,
      }).addTo(layer);
    }
    return () => {
      layer.remove();
    };
  }, [preview]);
  return (
    <>
      <div
        className={css.leaf}
        aria-label="Mapa działek. Kliknij wewnątrz działki."
        ref={node}
      />
      {warning && (
        <p className={css.warning}>Nie udało się pobrać podkładu mapy.</p>
      )}
    </>
  );
}
