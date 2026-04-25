import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { nanoid } from "nanoid";

type StoredBook = {
  id: string;
  name: string;
  url: string;
  sizeKb: number;
  uploadedAt: string;
};

const app = new Hono();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const uploadsDir = path.join(projectRoot, "uploads");
const dbPath = path.join(uploadsDir, "books.json");

async function ensureStorage() {
  await mkdir(uploadsDir, { recursive: true });

  try {
    await readFile(dbPath, "utf-8");
  } catch {
    await writeFile(dbPath, "[]", "utf-8");
  }
}

async function readBooks(): Promise<StoredBook[]> {
  await ensureStorage();
  const raw = await readFile(dbPath, "utf-8");

  try {
    return JSON.parse(raw) as StoredBook[];
  } catch {
    return [];
  }
}

async function writeBooks(books: StoredBook[]) {
  await writeFile(dbPath, JSON.stringify(books, null, 2), "utf-8");
}

app.get("/api/health", (c) => c.json({ ok: true }));

app.get("/api/books", async (c) => {
  const books = await readBooks();
  return c.json({ books });
});

app.post("/api/books", async (c) => {
  const form = await c.req.formData();
  const file = form.get("book");

  if (!(file instanceof File)) {
    return c.json({ error: "Файл ёфт нашуд." }, 400);
  }

  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    return c.json({ error: "Танҳо PDF иҷозат аст." }, 400);
  }

  await ensureStorage();

  const safeName = file.name.replace(/[^a-zA-Z0-9_.-]/g, "_");
  const fileName = `${nanoid(10)}-${safeName}`;
  const filePath = path.join(uploadsDir, fileName);

  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, bytes);

  const newBook: StoredBook = {
    id: nanoid(12),
    name: file.name,
    url: `/uploads/${fileName}`,
    sizeKb: Math.max(1, Math.round(file.size / 1024)),
    uploadedAt: new Date().toISOString(),
  };

  const books = await readBooks();
  const updated = [newBook, ...books];
  await writeBooks(updated);

  return c.json({ book: newBook }, 201);
});

app.use("/uploads/*", serveStatic({ root: "./" }));

const port = Number(process.env.PORT ?? 3000);

if (process.env.NODE_ENV !== "test") {
  ensureStorage().then(() => {
    serve({ fetch: app.fetch, port });
  });
}

export default app;
