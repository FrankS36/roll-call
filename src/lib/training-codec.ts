export interface TrainingPayload {
  shift: string;
  date: string;
  category: string;
  title: string;
  body: string;
  passdown?: string;
  code: string; // access code for reference
}

export function encodeTraining(data: TrainingPayload): string {
  const json = JSON.stringify(data);
  if (typeof window !== "undefined") {
    return btoa(unescape(encodeURIComponent(json)));
  }
  return Buffer.from(json, "utf-8").toString("base64");
}

export function decodeTraining(encoded: string): TrainingPayload | null {
  try {
    const json =
      typeof window !== "undefined"
        ? decodeURIComponent(escape(atob(encoded)))
        : Buffer.from(encoded, "base64").toString("utf-8");
    return JSON.parse(json);
  } catch {
    return null;
  }
}
