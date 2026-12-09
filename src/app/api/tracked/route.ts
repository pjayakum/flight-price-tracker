import { flightService } from "@/server/container";
import { errorResponse, unexpectedErrorResponse, validationErrorResponse } from "@/server/http/responses";
import { trackedRequestSchema } from "@/shared/schemas";

/**
 * POST /api/tracked
 * Body: { routes: [{ id, origin, destination, departFrom, departTo }, …] }
 *
 * The saved routes live in the browser's localStorage, which the server
 * can't read, so the browser sends them here and gets back the current
 * lowest fare for each. It's a POST, not a GET, because a list of up to
 * 20 routes doesn't fit cleanly in a URL. It reads data and saves nothing.
 */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "VALIDATION_ERROR", "Request body must be valid JSON");
  }

  const parsed = trackedRequestSchema.safeParse(body);
  if (!parsed.success) return validationErrorResponse(parsed.error);

  try {
    const result = await flightService.summarizeTracked(parsed.data.routes);
    return Response.json(result);
  } catch (error) {
    return unexpectedErrorResponse(error);
  }
}
