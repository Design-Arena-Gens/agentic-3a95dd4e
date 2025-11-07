import { NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";

const bodySchema = z.object({
  prompt: z.string().min(6, "Prompt must be at least 6 characters long."),
  mode: z.enum(["image", "video"]),
});

const structuredSchema = z.object({
  improved_prompt: z.string(),
  summary: z.string(),
  guidance: z.array(z.string()).min(1),
  variations: z.array(z.string()).min(1),
  video_plan: z
    .object({
      fps: z.union([z.number(), z.string()]).transform((value) =>
        typeof value === "number" ? value : Number.parseInt(value, 10),
      ),
      frames: z
        .array(
          z.object({
            title: z.string(),
            prompt: z.string(),
            description: z.string(),
          }),
        )
        .min(3)
        .max(8),
    })
    .optional(),
});

let openAIClient: OpenAI | null = null;

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY environment variable is not set.");
  }
  if (!openAIClient) {
    openAIClient = new OpenAI({ apiKey });
  }
  return openAIClient;
}

async function improvePrompt(prompt: string, mode: "image" | "video") {
  const client = getOpenAIClient();
  const response = await client.responses.create({
    model: "gpt-4.1-mini",
    input: [
      {
        role: "system",
        content:
          "You are an elite generative media prompt engineer. Rewrite prompts with concrete visual detail, lighting, camera guidance, and atmosphere. Always answer in English. When the mode is 'video', outline a short storyboard with 4-6 shots designed for a looping clip. Keep guidance focused and actionable.",
      },
      {
        role: "user",
        content: JSON.stringify({
          mode,
          prompt,
        }),
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "prompt_upgrade",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            improved_prompt: {
              type: "string",
              description:
                "The re-written, production-ready prompt for the requested media type.",
            },
            summary: {
              type: "string",
              description: "1-2 sentence overview of the final concept.",
            },
            guidance: {
              type: "array",
              minItems: 2,
              maxItems: 4,
              items: {
                type: "string",
                description:
                  "Actionable creative or technical tip that should be preserved during rendering.",
              },
            },
            variations: {
              type: "array",
              minItems: 2,
              maxItems: 4,
              items: {
                type: "string",
                description:
                  "Alternative prompt angles that maintain the core idea while exploring different treatments.",
              },
            },
            video_plan: {
              type: "object",
              nullable: true,
              additionalProperties: false,
              description:
                "Storyboard only when mode=video. Each frame should advance the same scene with subtle motion.",
              properties: {
                fps: {
                  type: "integer",
                  minimum: 3,
                  maximum: 12,
                  description: "Playback speed for the generated storyboard clip.",
                },
                frames: {
                  type: "array",
                  minItems: 4,
                  maxItems: 6,
                  items: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                      title: {
                        type: "string",
                        description: "Short handle for the beat.",
                      },
                      prompt: {
                        type: "string",
                        description:
                          "Frame-specific rendering prompt with motion cues.",
                      },
                      description: {
                        type: "string",
                        description:
                          "Natural language description of what happens in the shot.",
                      },
                    },
                    required: ["title", "prompt", "description"],
                  },
                },
              },
              required: ["fps", "frames"],
            },
          },
          required: ["improved_prompt", "summary", "guidance", "variations"],
        },
      },
    },
  });

  const payload = response.output_text;

  if (!payload) {
    throw new Error("Failed to parse prompt improvement payload.");
  }

  const parsed = structuredSchema.safeParse(JSON.parse(payload));
  if (!parsed.success) {
    console.error("Prompt improvement parse error", parsed.error);
    throw new Error("Failed to refine prompt.");
  }

  return parsed.data;
}

async function generateImage(prompt: string) {
  const client = getOpenAIClient();
  const result = await client.images.generate({
    model: "gpt-image-1",
    prompt,
    size: "1024x1024",
    quality: "hd",
    response_format: "b64_json",
  });

  const base64 = result.data?.[0]?.b64_json;
  if (!base64) {
    throw new Error("No image returned from OpenAI.");
  }
  return `data:image/png;base64,${base64}`;
}

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { message: "OPENAI_API_KEY environment variable is not set." },
      { status: 500 },
    );
  }

  try {
    const body = await request.json();
    const { prompt, mode } = bodySchema.parse(body);

    const improved = await improvePrompt(prompt, mode);

    if (mode === "image") {
      const imageUrl = await generateImage(improved.improved_prompt);
      return NextResponse.json({
        improvedPrompt: improved.improved_prompt,
        summary: improved.summary,
        guidance: improved.guidance,
        variations: improved.variations,
        output: {
          type: "image",
          imageUrl,
        },
      });
    }

    if (!improved.video_plan) {
      throw new Error("Video plan is unavailable for video mode.");
    }

    const frames = await Promise.all(
      improved.video_plan.frames.map(async (frame) => ({
        title: frame.title,
        description: frame.description,
        imageUrl: await generateImage(
          `${improved.improved_prompt}\nFrame focus: ${frame.prompt}`,
        ),
      })),
    );

    return NextResponse.json({
      improvedPrompt: improved.improved_prompt,
      summary: improved.summary,
      guidance: improved.guidance,
      variations: improved.variations,
      output: {
        type: "video",
        fps: improved.video_plan.fps || 6,
        frames,
      },
    });
  } catch (error) {
    console.error(error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: error.issues[0]?.message ?? "Invalid request payload." },
        { status: 400 },
      );
    }
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Failed to generate media.",
      },
      { status: 500 },
    );
  }
}
