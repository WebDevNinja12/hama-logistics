import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { uploadToBlob, safeFilename } from "@/lib/blob";

/** Authenticated upload to Vercel Blob. */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const form = await req.formData();
    const file = form.get("file");
    const folder = String(form.get("folder") || "uploads").replace(/[^a-z0-9/_-]/gi, "");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "file required" }, { status: 400 });
    }
    const name = safeFilename(file.name || "file");
    const result = await uploadToBlob(file, {
      filename: `${folder || "uploads"}/${Date.now()}-${name}`,
      contentType: file.type || "application/octet-stream",
    });
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
