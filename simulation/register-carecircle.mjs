import { register } from "node:module";
import { pathToFileURL } from "node:url";

register("./carecircle-loader.mjs", pathToFileURL("./simulation/"));
