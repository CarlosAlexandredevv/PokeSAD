import "dotenv/config";
import { defineConfig } from "prisma/config";
import { withVerifyFullSsl } from "../src/lib/database-url";

export default defineConfig({
  schema: "schema.prisma",
  migrations: {
    path: "migrations",
  },
  datasource: {
    url: withVerifyFullSsl(process.env["DATABASE_URL"]),
  },
});
