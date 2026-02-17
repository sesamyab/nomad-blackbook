import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { motion } from "framer-motion";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { SPOTS } from "@/data/spots";

// Fix default marker icon
const goldIcon = new L.DivIcon({
  html: `<div style="width:12px;height:12px;background:hsl(40,60%,55%);border-radius:50%;border:2px solid hsl(40,80%,65%);box-shadow:0 0 12px hsl(40,60%,55%,0.5);"></div>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6],
  className: "",
});

const MapSection = () => {
  return (
    <section className="py-24 px-6 md:px-16 lg:px-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="mb-12"
      >
        <p className="font-sans text-xs uppercase tracking-[0.3em] text-primary mb-3">
          The Map
        </p>
        <h2 className="font-serif text-4xl md:text-5xl font-bold">
          Coordinates
        </h2>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="relative border border-border overflow-hidden grain"
        style={{ height: "500px" }}
      >
        <MapContainer
          center={[30, 20]}
          zoom={2}
          scrollWheelZoom={false}
          className="[&]:bg-background"
          style={{ height: "100%", width: "100%" }}
          attributionControl={false}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          {SPOTS.map((spot) => (
            <Marker key={spot.id} position={spot.coordinates} icon={goldIcon}>
              <Popup>
                <div className="font-sans text-xs p-1">
                  <strong className="block text-sm">{spot.name}</strong>
                  <span className="text-gray-500">{spot.city}, {spot.country}</span>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </motion.div>
    </section>
  );
};

export default MapSection;
