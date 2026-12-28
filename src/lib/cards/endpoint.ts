const KEY = "card-forge-endpoint";

export type EndpointSettings = {
  choice: string;
  baseUrl: string;
  apiKey: string;
  model: string;
};

export const emptyEndpoint: EndpointSettings = { choice: "", baseUrl: "", apiKey: "", model: "" };

export function loadEndpoint(): EndpointSettings {
  if (typeof localStorage === "undefined") return emptyEndpoint;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyEndpoint;
    const parsed = JSON.parse(raw) as Partial<EndpointSettings>;
    return {
      choice: typeof parsed.choice === "string" ? parsed.choice : "",
      baseUrl: typeof parsed.baseUrl === "string" ? parsed.baseUrl : "",
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      model: typeof parsed.model === "string" ? parsed.model : "",
    };
  } catch {
    return emptyEndpoint;
  }
}

export function saveEndpoint(next: EndpointSettings) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(next));
}
