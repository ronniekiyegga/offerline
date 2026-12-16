import "./src/config/env.js";
import { defineConfig } from "prisma/config";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "Missing DATABASE_URL (and optional DIRECT_URL for Neon). Set them in .env or .env.development.local.",
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url,
  },
});
