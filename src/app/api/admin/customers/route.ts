import { requireAdminApi } from "@/lib/auth/server";
import { directoryFilters, safeSearch } from "@/lib/validation/operations";

const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET(request: Request) {
  try {
    const session = await requireAdminApi();
    if (session.error) return reply({ error: session.error }, session.status);
    const parsed = directoryFilters.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!parsed.success)
      return reply({ error: "Invalid customer filters." }, 400);
    const f = parsed.data;
    if (f.id) {
      const { data: customer, error } = await session.supabase
        .from("profiles")
        .select(
          "id,full_name,first_name,last_name,email,phone,company_name,address,country,city,role,blocked,created_at,last_seen_at",
        )
        .eq("id", f.id)
        .eq("role", "client")
        .maybeSingle();
      if (error) return reply({ error: "Could not load customer." }, 503);
      if (!customer) return reply({ error: "Customer not found." }, 404);
      const [orders, tickets] = await Promise.all([
        session.supabase
          .from("orders")
          .select(
            "id,order_reference,service_title,status,created_at,updated_at",
            { count: "exact" },
          )
          .eq("user_id", f.id)
          .order("created_at", { ascending: false })
          .order("id")
          .range((f.page - 1) * 25, f.page * 25 - 1),
        session.supabase
          .from("support_tickets")
          .select("id,subject,status,created_at")
          .eq("user_id", f.id)
          .order("created_at", { ascending: false })
          .limit(25),
      ]);
      if (orders.error || tickets.error)
        return reply({ error: "Could not load customer activity." }, 503);
      const { data: history, error: historyError } = await session.supabase
        .from("order_events")
        .select("id,order_id,to_status,created_at")
        .in(
          "order_id",
          (orders.data ?? []).map((row) => row.id),
        )
        .order("created_at", { ascending: false })
        .limit(100);
      if (historyError)
        return reply({ error: "Could not load customer history." }, 503);
      return reply({
        customer,
        orders: orders.data,
        orderTotal: orders.count ?? 0,
        tickets: tickets.data,
        history,
      });
    }
    let query = session.supabase
      .from("profiles")
      .select(
        "id,full_name,email,phone,company_name,country,city,blocked,created_at",
        { count: "exact" },
      )
      .eq("role", "client");
    const search = safeSearch(f.search);
    if (search)
      query = query.or(
        `full_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`,
      );
    if (f.status !== "all") query = query.eq("blocked", f.status === "blocked");
    const { data, error, count } = await query
      .order(f.sort === "name" ? "full_name" : "created_at", {
        ascending: f.sort !== "newest",
      })
      .order("id")
      .range((f.page - 1) * 25, f.page * 25 - 1);
    if (error) return reply({ error: "Could not load customers." }, 503);
    return reply({ items: data ?? [], total: count ?? 0 });
  } catch {
    console.error(JSON.stringify({ event: "customer_directory_load_failed" }));
    return reply(
      { error: "Customer directory is temporarily unavailable." },
      503,
    );
  }
}
