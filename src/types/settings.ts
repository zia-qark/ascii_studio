import { z } from "zod";

export const LuminanceModelSchema = z.enum(["bt709", "bt601", "average", "max"]);
export type LuminanceModel = z.infer<typeof LuminanceModelSchema>;

export const RampIdSchema = z.enum([
  "classic",
  "detailed",
  "minimal",
  "block",
  "binary",
  "numeric",
  "alphabet",
  "custom",
]);
export type RampId = z.infer<typeof RampIdSchema>;

export const ColorModeSchema = z.enum([
  "rgb",
  "grayscale",
  "monochrome",
  "sepia",
  "terminal-green",
  "amber-terminal",
  "blue-terminal",
  "custom-palette",
]);
export type ColorMode = z.infer<typeof ColorModeSchema>;

export const EdgeDetectionSchema = z.enum(["none", "sobel", "laplacian"]);
export type EdgeDetection = z.infer<typeof EdgeDetectionSchema>;

export const DitheringModeSchema = z.enum(["none", "floyd-steinberg", "ordered"]);
export type DitheringMode = z.infer<typeof DitheringModeSchema>;

export const FontFamilySchema = z.enum([
  "JetBrains Mono",
  "Fira Code",
  "IBM Plex Mono",
  "monospace",
]);
export type FontFamily = z.infer<typeof FontFamilySchema>;

export const CropRectSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0.05).max(1),
  height: z.number().min(0.05).max(1),
});
export type CropRect = z.infer<typeof CropRectSchema>;

export const EditorSettingsSchema = z.object({
  // Transforms
  crop: CropRectSchema,
  rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
  flipHorizontal: z.boolean(),
  flipVertical: z.boolean(),

  // Image Adjustments
  brightness: z.number().min(-100).max(100),
  contrast: z.number().min(-100).max(100),
  gamma: z.number().min(0.2).max(3.0),
  saturation: z.number().min(-100).max(100),
  grayscale: z.boolean(),
  invert: z.boolean(),
  thresholdEnabled: z.boolean(),
  threshold: z.number().min(0).max(255),
  posterizeLevels: z.number().int().min(0).max(16),
  sharpen: z.number().min(0).max(100),
  blur: z.number().min(0).max(10),

  // Effects
  edgeDetection: EdgeDetectionSchema,
  edgeStrength: z.number().min(0).max(100),
  dithering: DitheringModeSchema,
  gradientMapping: z.boolean(),

  // ASCII Conversion
  columns: z.number().int().min(16).max(320),
  aspectRatio: z.number().min(0.3).max(1.2),
  luminanceModel: LuminanceModelSchema,
  rampId: RampIdSchema,
  customRamp: z.string(),
  reverseRamp: z.boolean(),
  deduplicateRamp: z.boolean(),
  preserveWhitespace: z.boolean(),
  autoCalibrateDensity: z.boolean(),

  // Color
  colorMode: ColorModeSchema,
  foregroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  customPalette: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).min(2),
  quantizeColors: z.number().int().min(0).max(64),

  // Typography
  fontFamily: FontFamilySchema,
  fontSize: z.number().min(6).max(28),
  fontWeight: z.enum(["400", "500", "700"]),
  lineHeight: z.number().min(0.8).max(1.6),
  letterSpacing: z.number().min(-2).max(6),
});

export type EditorSettings = z.infer<typeof EditorSettingsSchema>;

export const DEFAULT_SETTINGS: EditorSettings = {
  crop: { x: 0, y: 0, width: 1, height: 1 },
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,

  brightness: 0,
  contrast: 0,
  gamma: 1.0,
  saturation: 0,
  grayscale: false,
  invert: false,
  thresholdEnabled: false,
  threshold: 128,
  posterizeLevels: 0,
  sharpen: 0,
  blur: 0,

  edgeDetection: "none",
  edgeStrength: 50,
  dithering: "none",
  gradientMapping: false,

  columns: 100,
  aspectRatio: 0.5,
  luminanceModel: "bt709",
  rampId: "classic",
  customRamp: "@%#*+=-:. ",
  reverseRamp: false,
  deduplicateRamp: false,
  preserveWhitespace: true,
  autoCalibrateDensity: false,

  colorMode: "monochrome",
  foregroundColor: "#e5e7eb",
  backgroundColor: "#0e0f11",
  customPalette: ["#0e0f11", "#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#f3f4f6"],
  quantizeColors: 0,

  fontFamily: "JetBrains Mono",
  fontSize: 11,
  fontWeight: "400",
  lineHeight: 1.05,
  letterSpacing: 0,
};

export interface ImageMetadata {
  name: string;
  mimeType: string;
  fileSize: number;
  width: number;
  height: number;
  wasDownscaled: boolean;
  originalWidth: number;
  originalHeight: number;
}

export const ProjectSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  name: z.string().min(1).max(120),
  createdAt: z.number(),
  updatedAt: z.number(),
  settings: EditorSettingsSchema,
  imageName: z.string().optional(),
  imageMimeType: z.string().optional(),
  imageDataUrl: z.string().optional(),
  imageWidth: z.number().optional(),
  imageHeight: z.number().optional(),
});

export type StoredProject = z.infer<typeof ProjectSchema>;

export interface PresetDefinition {
  id: string;
  name: string;
  description: string;
  isBuiltIn: boolean;
  patch: Partial<EditorSettings>;
}

export const UserPreferencesSchema = z.object({
  rendererMode: z.enum(["text", "canvas"]).default("canvas"),
  viewMode: z.enum(["split", "ascii", "original"]).default("split"),
  pixelRatio: z.number().min(1).max(3).default(2),
  customPresets: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        description: z.string(),
        isBuiltIn: z.literal(false),
        patch: EditorSettingsSchema.partial(),
      })
    )
    .default([]),
});

export type UserPreferences = z.infer<typeof UserPreferencesSchema>;
