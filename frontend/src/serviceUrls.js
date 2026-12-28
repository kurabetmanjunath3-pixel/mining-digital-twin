const LOCAL_URLS = {
  api: "http://127.0.0.1:8001",
  titiler: "http://127.0.0.1:8000",
  tiles: "http://127.0.0.1:7800"
};

// Where Nginx serves each service on the website's own address
const SERVER_PATHS = {
  api: "",
  titiler: "/titiler",
  tiles: "/tiles"
};

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

// The base URL of a service: the configured one if there is one, else the
// local port on a laptop, else the address the page was opened at. The last
// one means the live site works on any domain without a rebuild.
// Always absolute, because MapLibre does not accept relative tile URLs.
export function serviceUrl(service, configured, pageLocation) {
  if (configured) {
    return configured;
  }

  return LOCAL_HOSTS.includes(pageLocation.hostname)
    ? LOCAL_URLS[service]
    : pageLocation.origin + SERVER_PATHS[service];
}
