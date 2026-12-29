import type { AsciiGrid, ConversionProgress } from "@/types/ascii";
import type { EditorSettings } from "@/types/settings";
import { runConversionPipeline } from "./pipeline";

export interface WorkerConvertRequest {
  type: "convert";
  requestId: number;
  width: number;
  height: number;
  buffer: ArrayBuffer;
  settings: EditorSettings;
}

export type WorkerMessageOut =
  | { type: "progress"; progress: ConversionProgress }
  | { type: "result"; requestId: number; grid: AsciiGrid }
  | { type: "error"; requestId: number; message: string };

let latestRequestId = 0;

self.onmessage = (event: MessageEvent<WorkerConvertRequest>) => {
  const msg = event.data;
  if (msg.type !== "convert") return;

  latestRequestId = Math.max(latestRequestId, msg.requestId);

  // Skip stale work immediately if a newer request already arrived
  if (msg.requestId < latestRequestId) return;

  try {
    const data = new Uint8ClampedArray(msg.buffer);
    const grid = runConversionPipeline(
      { width: msg.width, height: msg.height, data },
      msg.settings,
      (stage, percent) => {
        if (msg.requestId < latestRequestId) return;
        const out: WorkerMessageOut = {
          type: "progress",
          progress: { requestId: msg.requestId, stage, percent },
        };
        self.postMessage(out);
      }
    );

    if (msg.requestId < latestRequestId) return;

    const out: WorkerMessageOut = {
      type: "result",
      requestId: msg.requestId,
      grid,
    };
    self.postMessage(out);
  } catch (err) {
    const out: WorkerMessageOut = {
      type: "error",
      requestId: msg.requestId,
      message: err instanceof Error ? err.message : "Conversion failed in worker",
    };
    self.postMessage(out);
  }
};
