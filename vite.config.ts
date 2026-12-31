import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { readFileSync } from "node:fs";
const licenses = [
  "phaser/LICENSE.md",
  "peerjs/LICENSE",
  "peerjs-js-binarypack/LICENSE",
  "peerjs/node_modules/eventemitter3/LICENSE",
  "webrtc-adapter/LICENSE.md",
  "sdp/LICENSE",
  "@msgpack/msgpack/LICENSE",
  "@fontsource/chakra-petch/LICENSE",
  "@fontsource/press-start-2p/LICENSE",
]
  .map((file) => readFileSync("node_modules/" + file, "utf8"))
  .join("\n");
export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: "notices",
      transformIndexHtml: (html) =>
        html.replace("</body>", "<!--" + licenses + "--></body>"),
    },
  ],
  build: { chunkSizeWarningLimit: 1800 },
});
