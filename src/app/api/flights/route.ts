import { flightService } from "@/server/container";
import { unexpectedErrorResponse, validationErrorResponse } from "@/server/http/responses";
import { flightSearchQuerySchema } from "@/shared/schemas";

/**
 * GET /api/flights?origin=SEA&destination=JFK&departFrom=2027-01-10&departTo=2027-01-24
 *
 * A search reads data and changes nothing, so it's a GET and the whole
 * query fits in the URL. Uses the standard Web `Request`, so the handler
 * can be tested by calling it directly with no server running.
 */
export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;

  const parsed = flightSearchQuerySchema.safeParse({
    origin: params.get("origin") ?? "",
    destination: params.get("destination") ?? "",
    departFrom: params.get("departFrom") ?? "",
    departTo: params.get("departTo") ?? "",
  });
  if (!parsed.success) return validationErrorResponse(parsed.error);

  try {
    const result = await flightService.search(parsed.data);
    return Response.json(result);
  } catch (error) {
    return unexpectedErrorResponse(error);
  }
}
