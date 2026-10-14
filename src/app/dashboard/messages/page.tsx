"use client";

import { createClient } from "@/lib/supabase/client";
import { getServiceBySlug } from "@/lib/services/catalog";
import { Loader2, MessageSquare, Paperclip, Search, Send } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

type OrderThread = {
    id: string;
    service_slug: string | null;
    service_title: string | null;
    status: string;
    created_at: string;
};

type Message = {
    id: string;
    body: string;
    sender_id: string;
    created_at: string;
};

export default function MessagesPage() {
    const supabase = useMemo(() => createClient(), []);
    const [userId, setUserId] = useState("");
    const [orders, setOrders] = useState<OrderThread[]>([]);
    const [activeOrderId, setActiveOrderId] = useState("");
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [fileUrl, setFileUrl] = useState("");
    const [sending, setSending] = useState(false);

    useEffect(() => {
        async function loadThreads() {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                setLoading(false);
                return;
            }

            setUserId(user.id);
            const { data } = await supabase
                .from("orders")
                .select("id, service_slug, service_title, status, created_at")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            const threads = (data as OrderThread[]) ?? [];
            setOrders(threads);
            setActiveOrderId(threads[0]?.id ?? "");
            setLoading(false);
        }

        loadThreads();
    }, [supabase]);

    useEffect(() => {
        async function loadMessages() {
            if (!activeOrderId) {
                setMessages([]);
                return;
            }

            const { data } = await supabase
                .from("messages")
                .select("id, body, sender_id, created_at")
                .eq("order_id", activeOrderId)
                .order("created_at", { ascending: true });

            setMessages((data as Message[]) ?? []);
        }

        loadMessages();
    }, [activeOrderId, supabase]);

    const activeOrder = orders.find((order) => order.id === activeOrderId);

    const handleSend = async (event: React.FormEvent) => {
        event.preventDefault();
        const text = [message.trim(), fileUrl.trim() ? `File: ${fileUrl.trim()}` : ""].filter(Boolean).join("\n");

        if (!activeOrderId || !text) return;

        setSending(true);
        const { data, error } = await supabase
            .from("messages")
            .insert({
                order_id: activeOrderId,
                sender_id: userId,
                body: text,
                read: false,
            })
            .select("id, body, sender_id, created_at")
            .single();

        setSending(false);

        if (error) {
            toast.error(error.message);
            return;
        }

        setMessages((current) => [...current, data as Message]);
        setMessage("");
        setFileUrl("");
    };

    if (loading) {
        return (
            <div className="flex min-h-[400px] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-corporate-green" />
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-9rem)] min-h-[620px] space-y-6">
            <header>
                <p className="text-sm font-bold uppercase tracking-wider text-corporate-green">Messages</p>
                <h1 className="mt-1 text-3xl font-black">Support conversations</h1>
            </header>

            <div className="grid h-full overflow-hidden rounded-[2rem] border border-border/60 bg-white shadow-sm dark:bg-[#1D2027] lg:grid-cols-[340px_1fr]">
                <aside className="border-b border-border/60 bg-muted/30 lg:border-b-0 lg:border-r">
                    <div className="border-b border-border/60 p-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <input placeholder="Search orders" className="h-11 w-full rounded-2xl border border-border bg-background pl-10 pr-4 text-sm outline-none" />
                        </div>
                    </div>
                    <div className="max-h-[260px] overflow-y-auto lg:max-h-none">
                        {orders.length === 0 ? (
                            <div className="p-6 text-center">
                                <MessageSquare className="mx-auto h-10 w-10 text-muted-foreground/40" />
                                <p className="mt-3 font-bold">No order threads yet</p>
                                <p className="mt-1 text-sm text-muted-foreground">Create an order to start support chat.</p>
                            </div>
                        ) : (
                            orders.map((order) => {
                                const service = order.service_slug ? getServiceBySlug(order.service_slug) : null;
                                return (
                                    <button
                                        key={order.id}
                                        type="button"
                                        onClick={() => setActiveOrderId(order.id)}
                                        className={`flex w-full gap-3 border-b border-border/50 p-4 text-left transition hover:bg-muted ${
                                            activeOrderId === order.id ? "bg-corporate-green/10" : ""
                                        }`}
                                    >
                                        <div className="h-12 w-12 overflow-hidden rounded-2xl bg-muted">
                                            {service?.image ? <img src={service.image} alt="" className="h-full w-full object-cover" /> : <MessageSquare className="m-3 h-6 w-6 text-muted-foreground" />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-black">{order.service_title ?? service?.title ?? "Order support"}</p>
                                            <p className="mt-1 text-xs text-corporate-green">#{order.id.slice(0, 8).toUpperCase()}</p>
                                            <p className="mt-1 text-xs text-muted-foreground">{order.status.replace("_", " ")}</p>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </aside>

                <section className="flex min-h-0 flex-col">
                    <div className="border-b border-border/60 p-5">
                        <h2 className="font-black">{activeOrder?.service_title ?? "Select a conversation"}</h2>
                        <p className="text-xs text-muted-foreground">{activeOrder ? `Order #${activeOrder.id.slice(0, 8).toUpperCase()}` : "Order support and service inquiries"}</p>
                    </div>

                    <div className="flex-1 space-y-4 overflow-y-auto bg-background/60 p-5">
                        {messages.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-center">
                                <div>
                                    <MessageSquare className="mx-auto h-10 w-10 text-muted-foreground/40" />
                                    <p className="mt-3 font-bold">No messages yet</p>
                                    <p className="mt-1 text-sm text-muted-foreground">Send a message to Comipro support.</p>
                                </div>
                            </div>
                        ) : (
                            messages.map((item) => {
                                const mine = item.sender_id === userId;
                                return (
                                    <div key={item.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                                        <div className={`max-w-[82%] rounded-3xl px-4 py-3 text-sm shadow-sm ${mine ? "rounded-br-md bg-corporate-green text-white" : "rounded-bl-md bg-white text-foreground dark:bg-[#1D2027]"}`}>
                                            <p className="whitespace-pre-wrap">{item.body}</p>
                                            <p className={`mt-2 text-[10px] ${mine ? "text-white/70" : "text-muted-foreground"}`}>
                                                {new Date(item.created_at).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    <form onSubmit={handleSend} className="border-t border-border/60 bg-white p-4 dark:bg-[#1D2027]">
                        <div className="mb-3 flex items-center gap-2 rounded-2xl border border-dashed border-border bg-background px-3 py-2">
                            <Paperclip className="h-4 w-4 text-muted-foreground" />
                            <input value={fileUrl} onChange={(event) => setFileUrl(event.target.value)} placeholder="Optional file/image URL" className="min-w-0 flex-1 bg-transparent text-xs outline-none" />
                        </div>
                        <div className="flex items-end gap-3 rounded-3xl border border-border bg-background p-2">
                            <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={1} placeholder="Type your message..." className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-3 py-2 text-sm outline-none" />
                            <button type="submit" disabled={sending || !activeOrderId || (!message.trim() && !fileUrl.trim())} className="flex h-11 w-11 items-center justify-center rounded-2xl bg-corporate-green text-white disabled:opacity-50">
                                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </div>
    );
}
