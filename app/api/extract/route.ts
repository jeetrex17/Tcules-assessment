import { ExtractionError, extractFromNotes } from "@/lib/extract";
import { ExtractRequest, type ApiResult, type ExtractionResponse } from "@/lib/types";

export const maxDuration = 60;

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = ExtractRequest.safeParse(body);

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid request.";
    return Response.json({ error: message } satisfies ApiResult<never>, { status: 400 });
  }

  try {
    const data = await extractFromNotes(parsed.data);
    return Response.json({ data } satisfies ApiResult<ExtractionResponse>);
  } catch (error) {
    const status = error instanceof ExtractionError ? error.status : 500;
    const message =
      error instanceof ExtractionError ? error.message : "Something went wrong. Please try again.";
    return Response.json({ error: message } satisfies ApiResult<never>, { status });
  }
}
