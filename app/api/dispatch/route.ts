import { NextResponse } from 'next/server';
import type { Zone } from '../../types';

export const dynamic = 'force-dynamic';

const DEMO_ZONES: Zone[] = [
  {
    district: "Tenderloin",
    latitude: 37.7847,
    longitude: -122.4145,
    map_hex_code: "#ef4444",
    risk_score_percent: 94,
    resource_status: "CRITICAL DEFICIT",
    live_recommendation: "Redeploy 2 engines from Financial District immediately.",
    potential_seconds_saved: 152,
    engines_deployed: 1,
    active_incidents: 15,
  },
  {
    district: "Mission",
    latitude: 37.7599,
    longitude: -122.4148,
    map_hex_code: "#ef4444",
    risk_score_percent: 86,
    resource_status: "CRITICAL DEFICIT",
    live_recommendation: "Stage 1 backup engine and aerial ladder near 16th St corridor.",
    potential_seconds_saved: 124,
    engines_deployed: 2,
    active_incidents: 12,
  },
  {
    district: "Bayview",
    latitude: 37.7295,
    longitude: -122.3826,
    map_hex_code: "#f97316",
    risk_score_percent: 78,
    resource_status: "DEFICIT",
    live_recommendation: "Shift 1 ladder truck closer to Third St industrial zone.",
    potential_seconds_saved: 96,
    engines_deployed: 2,
    active_incidents: 9,
  },
  {
    district: "South of Market",
    latitude: 37.7785,
    longitude: -122.4056,
    map_hex_code: "#f97316",
    risk_score_percent: 73,
    resource_status: "DEFICIT",
    live_recommendation: "Pre-position rapid response unit along Howard St.",
    potential_seconds_saved: 84,
    engines_deployed: 3,
    active_incidents: 8,
  },
  {
    district: "Chinatown",
    latitude: 37.7941,
    longitude: -122.4078,
    map_hex_code: "#eab308",
    risk_score_percent: 65,
    resource_status: "ELEVATED",
    live_recommendation: "High building density; keep Stockton St access clear.",
    potential_seconds_saved: 61,
    engines_deployed: 2,
    active_incidents: 6,
  },
  {
    district: "Nob Hill",
    latitude: 37.793,
    longitude: -122.4161,
    map_hex_code: "#eab308",
    risk_score_percent: 58,
    resource_status: "ELEVATED",
    live_recommendation: "Maintain current readiness; assist Tenderloin overflow if needed.",
    potential_seconds_saved: 48,
    engines_deployed: 2,
    active_incidents: 5,
  },
  {
    district: "Haight-Ashbury",
    latitude: 37.7692,
    longitude: -122.4481,
    map_hex_code: "#eab308",
    risk_score_percent: 52,
    resource_status: "ELEVATED",
    live_recommendation: "Monitor residential call spike near Golden Gate Park.",
    potential_seconds_saved: 40,
    engines_deployed: 3,
    active_incidents: 4,
  },
  {
    district: "Castro",
    latitude: 37.7609,
    longitude: -122.435,
    map_hex_code: "#22c55e",
    risk_score_percent: 38,
    resource_status: "OPTIMAL",
    live_recommendation: "Coverage balanced; units on standard standby.",
    potential_seconds_saved: 26,
    engines_deployed: 3,
    active_incidents: 3,
  },
  {
    district: "Financial District",
    latitude: 37.7946,
    longitude: -122.3999,
    map_hex_code: "#22c55e",
    risk_score_percent: 29,
    resource_status: "SURPLUS",
    live_recommendation: "1 engine available for cross-district reallocation to Tenderloin.",
    potential_seconds_saved: 22,
    engines_deployed: 5,
    active_incidents: 2,
  },
  {
    district: "Marina",
    latitude: 37.8015,
    longitude: -122.4368,
    map_hex_code: "#22c55e",
    risk_score_percent: 25,
    resource_status: "OPTIMAL",
    live_recommendation: "Coverage optimal; no redeployment required.",
    potential_seconds_saved: 18,
    engines_deployed: 3,
    active_incidents: 2,
  },
  {
    district: "Richmond District",
    latitude: 37.78,
    longitude: -122.4836,
    map_hex_code: "#22c55e",
    risk_score_percent: 21,
    resource_status: "SURPLUS",
    live_recommendation: "1 reserve unit available to back up central districts.",
    potential_seconds_saved: 16,
    engines_deployed: 4,
    active_incidents: 1,
  },
  {
    district: "Sunset District",
    latitude: 37.7602,
    longitude: -122.4945,
    map_hex_code: "#22c55e",
    risk_score_percent: 18,
    resource_status: "OPTIMAL",
    live_recommendation: "Low call volume; standard station coverage sufficient.",
    potential_seconds_saved: 12,
    engines_deployed: 3,
    active_incidents: 1,
  },
];

export async function GET() {
  if (process.env.USE_LIVE_DATABRICKS !== "true") {
    return NextResponse.json(DEMO_ZONES);
  }

  try {
    const host = process.env.DATABRICKS_HOST || "dbc-c0df26d7-b728.cloud.databricks.com";
    const path = process.env.DATABRICKS_HTTP_PATH || "/sql/1.0/warehouses/f125ebbd74c6efe5";
    const token = process.env.DATABRICKS_API_TOKEN || "";

    if (!token) {
      return NextResponse.json(DEMO_ZONES);
    }

    const warehouseId = path.split('/').pop();
    const baseUrl = host.startsWith('http') ? host : `https://${host}`;
    const apiUrl = `${baseUrl}/api/2.0/sql/statements`;

    const query = `
      SELECT * FROM cobratech.default.gold_web_live_engine 
      WHERE latitude IS NOT NULL
    `;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        warehouse_id: warehouseId,
        statement: query,
        wait_timeout: "30s",
        on_wait_timeout: "CONTINUE",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.warn("Databricks rejected token/workspace — serving demo data:", data);
      return NextResponse.json(DEMO_ZONES);
    }

    if (data.status && data.status.state === "SUCCEEDED") {
      const columns: string[] = data.manifest.schema.columns.map(
        (col: { name: string }) => col.name
      );
      const rows = data.result?.data_typed_array || data.result?.data_array || [];

      if (rows.length === 0) {
        return NextResponse.json(DEMO_ZONES);
      }

      const formattedData = rows.map((rowArray: unknown[]) => {
        const rowObject: Record<string, unknown> = {};
        rowArray.forEach((value: unknown, index: number) => {
          rowObject[columns[index]] =
            typeof value === "string" && !isNaN(Number(value)) && value.trim() !== ""
              ? Number(value)
              : value;
        });
        return rowObject;
      });

      return NextResponse.json(formattedData);
    }

    return NextResponse.json(DEMO_ZONES);
  } catch (error: unknown) {
    console.warn("Databricks unreachable — serving demo data:", error);
    return NextResponse.json(DEMO_ZONES);
  }
}