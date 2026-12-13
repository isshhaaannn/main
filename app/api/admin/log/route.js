import { adminRoute } from "@/lib/server/adminRoute";
import { readLog } from "@/lib/server/adminLog";

export const GET = adminRoute("log", ({ request }) => readLog(new URL(request.url).searchParams.get("before")));
