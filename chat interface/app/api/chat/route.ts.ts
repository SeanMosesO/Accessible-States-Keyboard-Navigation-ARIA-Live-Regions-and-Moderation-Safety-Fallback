import { NextResponse } from 'next/server';

const MODERATION_TRIGGER = 'TRIGGER_MODERATION_BLOCK';

export async function POST(req: Request) {
  const { messages } = await req.json();
  const lastMessage = messages?.[messages.length - 1];

  // Simulate a moderation block without invoking a live LLM
  if (lastMessage?.content?.includes(MODERATION_TRIGGER)) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        // Vercel AI SDK Data Stream Protocol: 'd:' denotes finish metadata
        const finishPayload = JSON.stringify({
          finishReason: 'content_filter',
          usage: { promptTokens: 12, completionTokens: 0 },
        });
        controller.enqueue(encoder.encode(`d:${finishPayload}\n`));
        controller.close();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Vercel-AI-Data-Stream': 'v1',
      },
    });
  }

  // Simulated streaming response for standard prompts
  const encoder = new TextEncoder();
  const mockResponse =
    'Here is a simulated accessible streaming response. You can press Escape at any time to abort this stream, or let it finish to verify automatic focus restoration.';
  const chunks = mockResponse.split(' ');

  const stream = new ReadableStream({
    async start(controller) {
      for (const word of chunks) {
        await new Promise((resolve) => setTimeout(resolve, 120));
        // '0:' denotes a text delta chunk in the AI SDK stream format
        controller.enqueue(encoder.encode(`0:${JSON.stringify(word + ' ')}\n`));
      }
      const finishPayload = JSON.stringify({
        finishReason: 'stop',
        usage: { promptTokens: 15, completionTokens: chunks.length },
      });
      controller.enqueue(encoder.encode(`d:${finishPayload}\n`));
      controller.close();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Vercel-AI-Data-Stream': 'v1',
    },
  });
}