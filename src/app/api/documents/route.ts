import { NextRequest, NextResponse } from "next/server";
import { deleteDocument, listDocuments } from "@/lib/retrieval/vectorStore";

export async function GET() {
  const documents = await listDocuments();
  return NextResponse.json({ documents });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Missing ?id= query parameter." },
      { status: 400 }
    );
  }
  const removed = await deleteDocument(id);
  if (!removed) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
