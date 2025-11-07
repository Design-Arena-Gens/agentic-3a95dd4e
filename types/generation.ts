export type GenerationMode = "image" | "video";

export interface GenerationRequestPayload {
  prompt: string;
  mode: GenerationMode;
}

export interface ImageResultPayload {
  type: "image";
  imageUrl: string;
}

export interface VideoFrame {
  title: string;
  description: string;
  imageUrl: string;
}

export interface VideoResultPayload {
  type: "video";
  fps: number;
  frames: VideoFrame[];
}

export type ResultPayload = ImageResultPayload | VideoResultPayload;

export interface GenerationResponsePayload {
  improvedPrompt: string;
  summary: string;
  guidance: string[];
  variations: string[];
  output: ResultPayload;
}

export interface ApiErrorPayload {
  message: string;
}
