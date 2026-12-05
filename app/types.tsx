export interface Zone {
  district: string;
  latitude: number;
  longitude: number;
  map_hex_code: string;
  risk_score_percent: number;
  resource_status: string;
  live_recommendation: string;
  potential_seconds_saved: number;
  engines_deployed: number;
  active_incidents: number;
}