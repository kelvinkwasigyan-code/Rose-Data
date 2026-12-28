import { NextResponse } from "next/server";
import {
  INITIAL_ANNOUNCEMENTS,
  type AdminAnnouncement,
} from "@/data/bundles";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { sendWebPushToRole } from "@/lib/web-push";

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("announcements")
      .select("id, title, message, priority, created_at")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(12);

    if (!error && data) {
      const items: AdminAnnouncement[] = data.map((row) => ({
        id: row.id as string,
        title: row.title as string,
        message: row.message as string,
        priority: row.priority === "important" ? "important" : "info",
        createdAt: new Date(row.created_at as string).toLocaleDateString(),
      }));
      return NextResponse.json({ announcements: items, source: "database" });
    }
  }

  return NextResponse.json({
    announcements: INITIAL_ANNOUNCEMENTS,
    source: "preview",
  });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { title?: string; message?: string; priority?: string };
  try {
    body = (await request.json()) as {
      title?: string;
      message?: string;
      priority?: string;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const title = body.title?.trim().slice(0, 80);
  const message = body.message?.trim().slice(0, 220);
  const priority = body.priority === "important" ? "important" : "info";

  if (!title || !message) {
    return NextResponse.json(
      { error: "Title and message are required." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("announcements")
      .insert({
        title,
        message,
        priority,
        active: true,
      })
      .select("id, title, message, priority, created_at")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "Failed to publish announcement." },
        { status: 500 }
      );
    }

    void sendWebPushToRole("all", {
      title,
      body: message,
      url: "/",
      tag: `announcement-${data.id as string}`,
    });

    return NextResponse.json({
      announcement: {
        id: data.id as string,
        title: data.title as string,
        message: data.message as string,
        priority: data.priority === "important" ? "important" : "info",
        createdAt: "Admin • Just now",
      },
    });
  }

  void sendWebPushToRole("all", {
    title,
    body: message,
    url: "/",
    tag: `announcement-${Date.now()}`,
  });

  return NextResponse.json({
    announcement: {
      id: `ann-${Date.now()}`,
      title,
      message,
      priority,
      createdAt: "Admin • Just now",
    },
  });
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id." }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from("announcements")
      .update({ active: false })
      .eq("id", id);
  }

  return NextResponse.json({ ok: true, id });
}