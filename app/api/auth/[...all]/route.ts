import { toNextJsHandler } from "better-auth/next-js";
import { hasDb } from "@/db";
import { auth } from "@/lib/auth";

const closed = () => Response.json({ error: "Sign-in is not open yet." }, { status: 503 });

export const { GET, POST } = hasDb ? toNextJsHandler(auth) : { GET: closed, POST: closed };
