import OpenAI from "openai";
import { ANSWER_SCHEMA, buildPrompt, type Page } from "./prompt.ts";

let client: OpenAI | undefined;

// AI 회사에 묻는 일은 이 파일에만 둔다. 나중에 다른 AI로 바꾸기 쉽게 하려는 것이다(D19).
export async function askOpenAI(page: Page): Promise<string> {
  client ??= new OpenAI({ timeout: 8_000, maxRetries: 1 });
  const { instructions, input } = buildPrompt(page);
  const response = await client.responses.create({
    model: "gpt-6-luna",
    max_output_tokens: 1024,
    instructions,
    input,
    reasoning: { effort: "low" },
    text: {
      format: {
        type: "json_schema",
        name: "topic",
        schema: ANSWER_SCHEMA,
        strict: true,
      },
    },
    // 보낸 글을 OpenAI에 남겨 두지 않는다.
    store: false,
  });
  if (response.status !== "completed" || !response.output_text) {
    throw Object.assign(new Error("OpenAI가 답을 끝내지 못했습니다."), {
      code: `OPENAI_${response.incomplete_details?.reason ?? response.status}`,
    });
  }
  const answer: { topic: string } = JSON.parse(response.output_text);
  return answer.topic;
}
