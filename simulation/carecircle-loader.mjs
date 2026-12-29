import { pathToFileURL } from "node:url";
import path from "node:path";

const careOsSrc = path.resolve(process.cwd(), "simulation/.cache/care-os/src");

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const mapped = path.join(careOsSrc, specifier.slice(2));
    const candidates = [mapped, `${mapped}.ts`, `${mapped}.tsx`, `${mapped}.js`];
    for (const candidate of candidates) {
      try {
        return await nextResolve(pathToFileURL(candidate).href, context);
      } catch {
        // try next extension
      }
    }
  }
  return nextResolve(specifier, context);
}
