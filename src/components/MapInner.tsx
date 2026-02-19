"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { SPOTS } from "@/data/spots";

export default function MapInner() {
    const containerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<L.Map | null>(null);

    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
            center: [30, 20],
            zoom: 2,
            scrollWheelZoom: false,
            attributionControl: false,
        });

        L.tileLayer(
            "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        ).addTo(map);

        const icon = L.divIcon({
            html: '<div style="width:12px;height:12px;background:hsl(40,60%,55%);border-radius:50%;border:2px solid hsl(40,80%,65%);box-shadow:0 0 12px hsl(40,60%,55%,0.5);"></div>',
            iconSize: [12, 12],
            iconAnchor: [6, 6],
            className: "",
        });

        for (const spot of SPOTS) {
            L.marker(spot.coordinates, { icon })
                .addTo(map)
                .bindPopup(
                    `<div class="font-sans text-xs p-1"><strong class="block text-sm">${spot.name}</strong><span class="text-gray-500">${spot.city}, ${spot.country}</span></div>`
                );
        }

        mapRef.current = map;

        return () => {
            map.remove();
            mapRef.current = null;
        };
    }, []);

    return <div ref={containerRef} style={{ height: "100%", width: "100%" }} />;
}
