export interface Spot {
  id: string;
  name: string;
  city: string;
  country: string;
  category: string;
  vibes: string[];
  description: string;
  image: string;
  coordinates: [number, number];
  wifiSpeed?: string;
  rating: number;
}

export const CITIES = [
  "All",
  "Tokyo",
  "Lisbon",
  "Mexico City",
  "Berlin",
  "Bangkok",
  "Buenos Aires",
] as const;

export const CATEGORIES = [
  "All",
  "Café",
  "Architecture",
  "Jazz Club",
  "Market",
  "Gallery",
  "Rooftop",
] as const;

import spotCafe from "@/assets/spot-cafe.jpg";
import spotArchitecture from "@/assets/spot-architecture.jpg";
import spotJazz from "@/assets/spot-jazz.jpg";
import spotMarket from "@/assets/spot-market.jpg";

export const SPOTS: Spot[] = [
  {
    id: "1",
    name: "Fuglen",
    city: "Tokyo",
    country: "Japan",
    category: "Café",
    vibes: ["quiet", "vintage", "laptop-friendly"],
    description: "Norwegian-Japanese coffee bar. Scandinavian furniture by day, cocktails by night. 480Mbps Wi-Fi.",
    image: spotCafe,
    coordinates: [35.6614, 139.6936],
    wifiSpeed: "480 Mbps",
    rating: 4.8,
  },
  {
    id: "2",
    name: "Barbican Centre",
    city: "Berlin",
    country: "Germany",
    category: "Architecture",
    vibes: ["brutalist", "monumental", "artistic"],
    description: "A cathedral of raw concrete. Europe's largest performing arts centre wrapped in uncompromising brutalism.",
    image: spotArchitecture,
    coordinates: [52.5200, 13.4050],
    rating: 4.9,
  },
  {
    id: "3",
    name: "Jazz Club Unterfahrt",
    city: "Berlin",
    country: "Germany",
    category: "Jazz Club",
    vibes: ["underground", "intimate", "smoky"],
    description: "Below street level, past a velvet curtain. No reservations, no pretense. Just the music.",
    image: spotJazz,
    coordinates: [52.5074, 13.4323],
    rating: 4.7,
  },
  {
    id: "4",
    name: "Chatuchak After Dark",
    city: "Bangkok",
    country: "Thailand",
    category: "Market",
    vibes: ["chaotic", "authentic", "nocturnal"],
    description: "15,000 stalls collapse into sensory overload. The night section is where the real finds hide.",
    image: spotMarket,
    coordinates: [13.7999, 100.5533],
    rating: 4.6,
  },
  {
    id: "5",
    name: "Café Janis",
    city: "Lisbon",
    country: "Portugal",
    category: "Café",
    vibes: ["artistic", "cozy", "laptop-friendly"],
    description: "Azulejo tiles meet MacBooks. The courtyard is a secret garden for deep work sessions.",
    image: spotCafe,
    coordinates: [38.7139, -9.1394],
    wifiSpeed: "520 Mbps",
    rating: 4.5,
  },
  {
    id: "6",
    name: "Salón Los Ángeles",
    city: "Mexico City",
    country: "Mexico",
    category: "Jazz Club",
    vibes: ["historic", "danceable", "legendary"],
    description: "Open since 1937. The oldest dance hall in the city, where cumbia meets contemporary jazz.",
    image: spotJazz,
    coordinates: [19.4508, -99.1427],
    rating: 4.8,
  },
];
