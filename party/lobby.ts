import type * as Party from "partykit/server";

export default class LobbyServer implements Party.Server {
    rooms: Set<string> = new Set();
    users: Map<string, { id: string, username: string, avatarUrl?: string }> = new Map();

    constructor(readonly room: Party.Room) { }

    onConnect(conn: Party.Connection, ctx: Party.ConnectionContext) {
        // Assign a default username
        const username = `Guest ${conn.id.slice(0, 4)}`;
        this.users.set(conn.id, { id: conn.id, username });

        // Send current state
        this.broadcastState();
    }

    onClose(conn: Party.Connection) {
        this.users.delete(conn.id);
        this.broadcastState();
    }

    broadcastState() {
        this.room.broadcast(JSON.stringify({
            type: 'state',
            rooms: Array.from(this.rooms),
            users: Array.from(this.users.values())
        }));
    }

    onMessage(message: string, sender: Party.Connection) {
        const data = JSON.parse(message);
        if (data.type === 'create') {
            const roomId = `game-${crypto.randomUUID()}`;
            this.rooms.add(roomId);
            this.broadcastState();
            sender.send(JSON.stringify({ type: 'created', roomId }));
        } else if (data.type === 'identify') {
            // Update user info with real Discord data
            this.users.set(sender.id, {
                id: sender.id,
                username: data.username,
                avatarUrl: data.avatarUrl
            });
            this.broadcastState();
        }
    }

    // Handle requests from Game parties
    async onRequest(req: Party.Request): Promise<Response> {
        const corsHeaders = {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
        };

        // Handle CORS preflight
        if (req.method === "OPTIONS") {
            return new Response(null, {
                headers: corsHeaders,
            });
        }

        if (req.method === "POST") {
            const body = await req.json() as any;
            if (body.type === 'auth') {
                const { code } = body;
                const clientId = this.room.env.DISCORD_CLIENT_ID || this.room.env.VITE_DISCORD_CLIENT_ID;
                const clientSecret = this.room.env.DISCORD_CLIENT_SECRET || this.room.env.VITE_DISCORD_CLIENT_SECRET;

                if (!clientId || !clientSecret) {
                    return new Response(JSON.stringify({ error: "Missing server configuration" }), {
                        status: 500,
                        headers: corsHeaders
                    });
                }

                // Exchange code for token
                const response = await fetch('https://discord.com/api/oauth2/token', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: new URLSearchParams({
                        client_id: clientId as string,
                        client_secret: clientSecret as string,
                        grant_type: 'authorization_code',
                        code,
                    }),
                });

                if (!response.ok) {
                    return new Response(JSON.stringify(await response.json()), {
                        status: response.status,
                        headers: corsHeaders
                    });
                }

                const data = await response.json();
                return new Response(JSON.stringify(data), {
                    headers: corsHeaders
                });
            }
        }
        return new Response("Invalid request", { status: 400, headers: corsHeaders });
    }
}

LobbyServer satisfies Party.Worker;
