// Chat assistant helpers without React.

import { getHelp } from "./helpText";

// Limits of the server (backend/chat.py)
const MAX_HISTORY = 9;
const MAX_SCREEN = 8000;


const round = (value) =>
  typeof value === "number" ? Math.round(value * 1000) / 1000 : value;

// "Name: a, b" for each entry that has a value
function toLines(entries) {
  return entries
    .filter(([, value]) => value != null && value !== "")
    .map(([name, value]) => `${name}: ${value}`)
    .join("\n");
}


// What the visitor sees now, as text, so that "why is this score high?"
// can be answered. Holds only values that are on the screen.
export function buildScreenState({
  year,
  mode,
  layers,
  environmentPoint,
  environmentContext,
  environmentData,
  situationAssessment,
  scenarioAssessment,
  hotspotMetric,
  selectedFeature
}) {
  const place = environmentContext?.administrative;
  const mine = environmentContext?.nearest_mine;
  const weather = environmentData?.weather;
  const air = environmentData?.air_quality;
  const risk = situationAssessment?.overallRisk;

  const visible = Object.keys(layers)
    .filter((name) => layers[name])
    .map((name) => getHelp(`layer-${name}`)?.label)
    .filter(Boolean);

  const domains = (assessment, scoreName) =>
    assessment
      ?.map((domain) =>
        domain[scoreName] == null
          ? `${domain.label} no data`
          : `${domain.label} ${round(domain[scoreName])} of 4`)
      .join("; ");

  return toLines([
    ["Selected year", year],
    ["View", mode === "3d" ? "Explore 3D" : "2D"],
    ["Layers switched on", visible.join(", ")],
    ["Change Hotspot is on for", hotspotMetric?.toUpperCase()],
    [
      "Feature clicked on the map",
      selectedFeature &&
        [
          selectedFeature.category,
          selectedFeature.title,
          selectedFeature.subtitle
        ].join(" / ")
    ],
    [
      "Assessed point",
      `${environmentPoint.latitude.toFixed(5)} N, ` +
        `${environmentPoint.longitude.toFixed(5)} E`
    ],
    ["Taluk", place?.taluk],
    ["District", place?.district],
    [
      "Nearest lease",
      mine?.distance_km != null &&
        `${mine.name ?? "unnamed"}, ${round(mine.distance_km)} km`
    ],
    [
      "Weather now (model)",
      weather &&
        `${weather.temperature} °C, ${weather.condition ?? ""}, ` +
        `rain ${weather.precipitation} mm, wind ${weather.wind_speed} km/h`
    ],
    [
      "Air now (model)",
      air &&
        `US AQI ${air.us_aqi}, PM2.5 ${air.pm2_5}, PM10 ${air.pm10}`
    ],
    [
      "Situation Assessment",
      situationAssessment &&
        `${situationAssessment.status}, score ${situationAssessment.score}. ` +
        situationAssessment.reasons.join(" ")
    ],
    [
      "GIS environmental risk",
      risk && `${risk.percent ?? "-"}% (${risk.label})`
    ],
    ["Domain scores", domains(situationAssessment?.domainRisks, "score")],
    [
      "Key risk drivers",
      situationAssessment?.keyRiskDrivers
        .map((driver) => `${driver.label} (${driver.risk.label})`)
        .join("; ")
    ],
    [
      "GIS conditions",
      situationAssessment?.gisIndicators
        .map((item) => `${item.label} ${item.value} (${item.detail})`)
        .join("; ")
    ],
    [
      "Scenario Mode result",
      scenarioAssessment &&
        `${scenarioAssessment.percent}% (${scenarioAssessment.label}), ` +
        `${domains(scenarioAssessment.domains, "scenarioScore")}`
    ]
  ].map(([name, value]) => [name, value || null]))
    .slice(0, MAX_SCREEN);
}


// Messages as the server takes them: the latest ones, starting with a
// question. Error notes stay in the window only.
export function toHistory(messages) {
  const recent = messages
    .filter((message) => message.role !== "error")
    .slice(-MAX_HISTORY);

  const first = recent.findIndex((message) => message.role === "user");

  return recent.slice(first).map(({ role, text }) => ({ role, text }));
}


export async function askAssistant(baseUrl, messages, screen, signal) {
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: toHistory(messages), screen }),
    signal
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || typeof data?.answer !== "string") {
    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : "The assistant could not be reached. Try again."
    );
  }

  return data.answer;
}


// An answer as blocks: { list, start, lines }, each line a list of
// { bold, text }. React then shows them as text, never as HTML.
export function parseAnswer(text) {
  const blocks = [];

  for (const raw of text.split("\n")) {
    const line = raw.trim();

    if (!line) {
      blocks.push(null);
      continue;
    }

    const bullet = line.match(/^(?:[-*•]|(\d+)[.)])\s+(.*)$/);
    const list = bullet ? (bullet[1] ? "ol" : "ul") : null;

    const parts = (bullet ? bullet[2] : line.replace(/^#+\s+/, ""))
      .split(/\*\*(.+?)\*\*/)
      .map((part, index) => ({ bold: index % 2 === 1, text: part }))
      .filter((part) => part.text);

    // A blank line between two items of the same list does not end it
    const last = blocks.at(-1) ?? (list ? blocks.at(-2) : null);

    if (last && last.list === list) {
      last.lines.push(parts);
    } else {
      blocks.push({
        list,
        // A numbered list goes on counting after a list inside it
        start: bullet?.[1] ? Number(bullet[1]) : undefined,
        lines: [parts]
      });
    }
  }

  return blocks.filter(Boolean);
}
