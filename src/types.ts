export type Stop = {
  id: string;
  name: string;
  town: string;
  state: string;
  latitude: number;
  longitude: number;
  // Set for NJ Transit stops; Coach USA stops leave it out.
  carrier?: 'NJT';
  // An NJ Transit search result on the same corner as the Coach USA stop listed just above it.
  sameCorner?: boolean;
  // NJ Transit's stop number, as on the sign at the stop.
  code?: string;
  // NJ Transit route numbers serving the stop (for a destination, only the ones also serving the origin).
  routes?: string[];
};

export type TripStop = { name: string; time: string; latitude: number; longitude: number };

export type Trip = {
  id: string;
  // Upstream journey id + service date, used to fetch live status.
  journeyId: string;
  serviceDate: string;
  route: string;
  carrier: string;
  carrierCode: string;
  fromZone: string | null;
  toZone: string | null;
  headsign: string;
  // Boarding gate at the departure stop (e.g. "410" at Port Authority), when the stop has one.
  gate: string | null;
  departure: string;
  arrival: string;
  approximate: boolean;
  stops: TripStop[];
};

// The same trip on another carrier: its stops near the route's two ends.
export type Leg = { from: Stop; to: Stop };

// only: the route numbers to show (e.g. ["166X"]); every route when missing.
// also: the other carrier's buses between the same places, shown together (Coach USA's 20 and NJ Transit's 166).
export type SavedRoute = { id: string; from: Stop; to: Stop; only?: string[]; also?: Leg };

export type Advisory = {
  id: string;
  heading: string;
  severity: 'high' | 'low' | 'info';
  paragraphs: string[];
  updated: string | null;
};

export type LiveTime = { scheduled: string; actual?: string; estimated?: string };

export type TripStatus = {
  state: string; // SCHEDULED | IN_PROGRESS | COMPLETED | CANCELED …
  vehicle: string | null;
  departure: LiveTime;
  arrival: LiveTime;
  position: { latitude: number; longitude: number; speedMph: number | null; updated: string | null } | null;
  retrieved: string | null;
};

// The day's weather at a stop, as the icon on the home screen shows it.
export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

// A National Weather Service warning or advisory in force at a stop: a winter storm, a flood, high wind.
// what: the gist ("Heavy snow expected. Total snow accumulations 6 to 10 inches."); until: when it ends, if known.
export type WeatherAlert = { id: string; event: string; what: string; until: string | null; severity: 'Moderate' | 'Severe' | 'Extreme' };

// A stop's forecast: today's sky, each coming hour's chance of rain (0–100), any weather alerts there, and when
// it was checked.
export type Forecast = { source: 'open-meteo' | 'nws'; today: Sky | null; hours: { time: string; rain: number }[]; alerts?: WeatherAlert[]; checked?: string };

// A live traffic incident on the roads our buses use (from TomTom). what: TomTom's words ("Stationary traffic"),
// road: its number ("US-9W"), from/to: the streets it lies between, points: [lat, lon] along it.
// Lincoln Tunnel traffic each way: the minutes it adds over an empty road, and the whole crossing's minutes.
export type TunnelDelays = Record<'toNyc' | 'toNj', { delayMin: number; minutes: number } | null>;

export type TrafficIncident = {
  id: string;
  kind: 'accident' | 'danger' | 'ice' | 'lane-closed' | 'road-closed' | 'road-works' | 'flooding' | 'broken-down';
  what: string | null;
  road: string | null;
  from: string | null;
  to: string | null;
  delayMin: number | null;
  until: string | null;
  points: [number, number][];
};
