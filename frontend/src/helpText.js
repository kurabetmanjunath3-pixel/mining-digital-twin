// ======================================================
// HELPER TEXTS
//
// The only place where the short explanations of tools and
// layers are written. An element shows its text on hover or
// keyboard focus when it carries data-help="<id>", and the
// Help list shows them all.
// `label` is the name as it appears on the button or toggle.
// ======================================================

export const HELP_GROUPS = [
  {
    title: "Tools",
    items: [
      {
        id: "view-2d",
        label: "2D",
        text: "Flat map seen from above. Best for comparing layers and selecting features."
      },
      {
        id: "view-3d",
        label: "Explore 3D",
        text: "Tilts the map and raises the terrain from elevation data. Heights are exaggerated to make hills easier to see."
      },
      {
        id: "scenario",
        label: "Scenario Mode",
        text: "What-if test. Raise or lower the risk of each domain and see how the overall score at the selected point would change. The map data does not change."
      },
      {
        id: "hotspot",
        label: "Change Hotspot",
        text: "Colours the map by how much each pixel changed between 2000 and the selected year. Choose NDVI or BSI to set what is compared."
      },
      {
        id: "data-info",
        label: "Data Info",
        text: "Shows where the change map comes from: source, years compared, processing, resolution and whether the two rasters line up."
      },
      {
        id: "watchlist",
        label: "Watchlist",
        text: "Saved hotspot locations to inspect, each with a status and a note."
      },
      {
        id: "chat",
        label: "Ask AI",
        text: "Answers questions about this website, its maps, scores and methods. It also knows the place you have selected. It can make mistakes, so check important numbers."
      }
    ]
  },
  {
    title: "Year and search",
    items: [
      {
        id: "year",
        label: "Year",
        text: "Changes the year of the mining extent, LULC, NDVI, LST and Bare Soil Index layers, the change map and the risk score. Other layers do not change with the year."
      },
      {
        id: "search",
        label: "Search",
        text: "Finds a mine, road, taluk or other mapped feature by name. Click a result to go to it on the map."
      }
    ]
  },
  {
    title: "Change Hotspot options",
    items: [
      {
        id: "metric-ndvi",
        label: "NDVI",
        text: "Compares vegetation. A drop since 2000 counts as a hotspot."
      },
      {
        id: "metric-bsi",
        label: "BSI",
        text: "Compares bare soil. A rise since 2000 counts as a hotspot."
      },
      {
        id: "filter-all",
        label: "All",
        text: "Shows every class: hotspots, stable areas and improvements."
      },
      {
        id: "filter-hotspots",
        label: "Hotspots",
        text: "Shows only the areas that got worse. Stable and improved areas are hidden."
      },
      {
        id: "filter-moderate",
        label: "Moderate+",
        text: "Shows moderate and high change, both hotspots and improvements."
      },
      {
        id: "filter-high",
        label: "High",
        text: "Shows only the strongest change, both hotspots and improvements."
      },
      {
        id: "watchlist-add",
        label: "Add to Watchlist",
        text: "Saves the selected point with its change result, so that it can be inspected later."
      }
    ]
  },
  {
    title: "Scenario options",
    items: [
      {
        id: "scenario-restoration",
        label: "Restoration",
        text: "Example where land is restored: lowers vegetation, soil and water risk."
      },
      {
        id: "scenario-pollution",
        label: "Pollution Control",
        text: "Example with cleaner air: lowers air risk only."
      },
      {
        id: "scenario-mining",
        label: "Mining Expansion",
        text: "Example with more mining: raises mining pressure most, and the other four risks by less."
      },
      {
        id: "scenario-slider",
        label: "Risk sliders",
        text: "Move right to make this risk worse, left to make it better. Each step is half a point on the 0 to 4 risk scale."
      },
      {
        id: "scenario-clear",
        label: "Clear Scenario",
        text: "Sets all five sliders back to zero."
      }
    ]
  },
  {
    title: "Location and assessment",
    items: [
      {
        id: "pick-location",
        label: "Select Map Location",
        text: "Click this, then click the map. Weather, air quality, change and risk are then shown for that point."
      },
      {
        id: "reset-location",
        label: "Reset",
        text: "Goes back to the default point in the study area."
      },
      {
        id: "refresh",
        label: "Refresh (↻)",
        text: "Loads the weather, air quality and map values of the selected point again."
      },
      {
        id: "card-location",
        label: "Location Context",
        text: "Taluk, district and watershed of the selected point, and the nearest mine and other mapped features."
      },
      {
        id: "card-weather",
        label: "Weather",
        text: "Current weather at the selected point. It comes from a weather model, not from a station on site."
      },
      {
        id: "card-air",
        label: "Air Quality",
        text: "Current US air quality index at the selected point. It comes from an air quality model, not from a sensor on site."
      },
      {
        id: "card-assessment",
        label: "Situation Assessment",
        text: "Risk score of the selected point, built from air, vegetation, soil, water and mining, with its main drivers. A screening aid, not a field measurement."
      },
      {
        id: "report",
        label: "Generate Assessment Report",
        text: "Opens the print window with a report for the selected point. Choose Save as PDF there to keep a copy."
      },
      {
        id: "assess-lease",
        label: "Assess This Lease",
        text: "Moves the selected point to the centre of this lease and assesses it there."
      },
      {
        id: "export-csv",
        label: "Export CSV",
        text: "Downloads the watchlist as a file that opens in Excel."
      }
    ]
  },
  {
    title: "Terrain",
    items: [
      {
        id: "layer-street",
        label: "Street Map",
        text: "Background map with roads and place names. Only one background shows at a time."
      },
      {
        id: "layer-satellite",
        label: "Satellite",
        text: "Background of satellite photos. Only one background shows at a time."
      },
      {
        id: "layer-elevation",
        label: "Elevation",
        text: "Height of the land in metres, from about 315 to 1109 m."
      }
    ]
  },
  {
    title: "Administrative and transportation",
    items: [
      {
        id: "layer-districtBoundary",
        label: "District Boundary",
        text: "Outlines of Ballari and Vijayanagara districts."
      },
      {
        id: "layer-talukBoundary",
        label: "Taluk Boundary",
        text: "Outlines of the taluks inside the two districts."
      },
      {
        id: "layer-roadNetwork",
        label: "Road Network",
        text: "Trunk, primary, secondary and tertiary roads."
      },
      {
        id: "layer-railwayNetwork",
        label: "Railway Network",
        text: "Railway lines."
      }
    ]
  },
  {
    title: "Mining",
    items: [
      {
        id: "layer-mining",
        label: "Mining Extent",
        text: "Open pits, dumps and other bare mined ground seen by satellite in February of the selected year. Old pits stay in until plants cover them."
      },
      {
        id: "layer-expiredMiningLease",
        label: "Expired Mining Lease",
        text: "Boundaries of leases that have ended. Click one on the map for its details."
      },
      {
        id: "layer-presentMiningLease",
        label: "Present Mining Lease",
        text: "Boundaries of current leases. Click one on the map for its details and to assess it."
      }
    ]
  },
  {
    title: "Geology",
    items: [
      {
        id: "layer-geology",
        label: "Geology",
        text: "Rocks grouped by geological age."
      },
      {
        id: "layer-geomorphology",
        label: "Geomorphology",
        text: "Landforms such as hills, plateaus, plains and mine dumps."
      },
      {
        id: "layer-lineament",
        label: "Lineament",
        text: "Long straight features in the ground, such as faults, dykes and fractures."
      }
    ]
  },
  {
    title: "Land & Vegetation",
    items: [
      {
        id: "layer-lulc",
        label: "LULC",
        text: "Land use and land cover: water, built-up, forest, farmland, barren land and mining. Available for 2010, 2015, 2020 and 2025."
      },
      {
        id: "layer-ndvi",
        label: "NDVI",
        text: "Vegetation index in five classes, from very low to very high green cover, for the selected year."
      },
      {
        id: "layer-vegetationLoss",
        label: "Vegetation Loss",
        text: "Vegetation change from 2000 to 2025, from severe loss to high gain. The moderate loss class also holds places with little change."
      },
      {
        id: "layer-bsi",
        label: "Bare Soil Index",
        text: "How much bare soil is exposed in the selected year, in five classes. Mines, fallow fields and dry land score high."
      }
    ]
  },
  {
    title: "Environment and air",
    items: [
      {
        id: "layer-lst",
        label: "LST",
        text: "Land surface temperature in °C for the selected year. This is the heat of the ground, not of the air."
      },
      {
        id: "layer-environmentalRisk",
        label: "Environmental Risk Map",
        text: "Regional risk score from a weighted overlay of terrain, land cover, vegetation, water, dust and distance to leases, in five classes. One map for all years. It is separate from the risk percentage shown for a clicked place."
      },
      {
        id: "layer-airPollution",
        label: "Air Pollution",
        text: "Mapped air pollution level in five classes, from very low to very high. Not live data."
      },
      {
        id: "layer-apsi",
        label: "APSI",
        text: "Air Pollution Susceptibility Index: how prone a place is to air pollution, from very low to very high."
      }
    ]
  },
  {
    title: "Water Environment",
    items: [
      {
        id: "layer-drainage",
        label: "Drainage",
        text: "Streams and rivers. Line width varies by river order."
      },
      {
        id: "layer-watershed",
        label: "Watershed",
        text: "Boundaries of watersheds. All the land inside one drains to the same outlet."
      },
      {
        id: "layer-drainageDensity",
        label: "Drainage Density",
        text: "How closely spaced the streams are, from class 1 (very low) to class 5 (very high)."
      },
      {
        id: "layer-turbidity",
        label: "Turbidity Index (2025)",
        text: "How cloudy the water is, from very low to very high. Shows only when the year is 2025."
      },
      {
        id: "layer-waterShrinkage",
        label: "Waterbody Shrinkage (2025)",
        text: "Places where water bodies have shrunk. Shows only when the year is 2025."
      }
    ]
  },
  {
    title: "Soil Environment",
    items: [
      {
        id: "layer-soilType",
        label: "Soil Type",
        text: "Main soil groups, such as Vertisols and Luvisols."
      },
      {
        id: "layer-soilErosion",
        label: "Soil Erosion",
        text: "Estimated risk of soil being washed away, from very low to very high."
      }
    ]
  }
];

const HELP_BY_ID = new Map(
  HELP_GROUPS.flatMap((group) =>
    group.items.map((item) => [item.id, item])
  )
);

export function getHelp(id) {
  return HELP_BY_ID.get(id) ?? null;
}
