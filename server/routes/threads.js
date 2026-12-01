// routes/threads.js: all four Threads routes backed by PostgreSQL through Prisma.
import { Router } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../prisma/client.js";

const router = Router();

// Prisma throws P2025 when update/delete targets a row that does not exist.
function isNotFound(error) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}

// Returns a positive integer id, or null if the URL param is not one.
function parseId(raw) {
  const id = parseInt(raw, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /api/threads: the whole list, newest first.
router.get("/", async (req, res, next) => {
  try {
    const threads = await prisma.thread.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json(threads);
  } catch (error) {
    next(error);
  }
});

// POST /api/threads: create a thread from { title, body }.
router.post("/", async (req, res, next) => {
  try {
    const { title, body = "" } = req.body || {};
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ error: "Title is required." });
    }

    // Explicit data object: only the fields we allow, never req.body as-is.
    const thread = await prisma.thread.create({
      data: { title: title.trim(), body: String(body).trim() },
    });
    res.status(201).json(thread);
  } catch (error) {
    next(error);
  }
});

// PUT /api/threads/:id: update the title and/or body of one thread.
router.put("/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "Invalid thread id." });

    const { title, body } = req.body || {};
    const data = {};
    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({ error: "Title cannot be empty." });
      }
      data.title = title.trim();
    }
    if (body !== undefined) data.body = String(body).trim();

    const thread = await prisma.thread.update({ where: { id }, data });
    res.status(200).json(thread);
  } catch (error) {
    if (isNotFound(error)) return res.status(404).json({ error: "Thread not found." });
    next(error);
  }
});

// DELETE /api/threads/:id: remove one thread, return the deleted record (200).
router.delete("/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "Invalid thread id." });

    const deleted = await prisma.thread.delete({ where: { id } });
    res.status(200).json(deleted);
  } catch (error) {
    if (isNotFound(error)) return res.status(404).json({ error: "Thread not found." });
    next(error);
  }
});

export default router;
