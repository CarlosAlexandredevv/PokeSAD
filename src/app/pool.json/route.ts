import pool from "../../../data/pool.json" with { type: "json" };

export function GET() {
  return Response.json(pool);
}
