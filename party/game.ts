import type * as Party from "partykit/server";

export default class GameServer implements Party.Server {
    users: Map<string, { id: string, username: string, avatarUrl?: string }> = new Map();

    constructor(readonly room: Party.Room) { }

    async onConnect(conn: Party.Connection, ctx: Party.ConnectionContext) {
        // Assign default guest name until identified
        this.users.set(conn.id, { id: conn.id, username: `Guest ${conn.id.slice(0, 4)}` });

        // Notify lobby that this room is active
        await this.updateLobby(true);

        // Broadcast player list
        this.broadcastState();
    }

    async onMessage(message: string, sender: Party.Connection) {
        const data = JSON.parse(message);
        if (data.type === 'identify') {
            this.users.set(sender.id, {
                id: sender.id,
                username: data.username,
                avatarUrl: data.avatarUrl
            });
            this.broadcastState();
        }
    }

    async onClose(conn: Party.Connection) {
        this.users.delete(conn.id);
        // Check if empty
        const connections = [...this.room.getConnections()];
        if (connections.length === 0) {
            await this.updateLobby(false);
        } else {
            this.broadcastState();
        }
    }

    broadcastState() {
        const players = Array.from(this.users.values());
        this.room.broadcast(JSON.stringify({ type: 'state', players }));
    }

    async updateLobby(active: boolean) {
        // We assume the lobby is the "main" party with id "lobby".
        try {
            await this.room.context.parties.main.get("lobby").fetch({
                method: "POST",
                body: JSON.stringify({ type: 'update_room', roomId: this.room.id, active })
            });
        } catch (e) {
            console.error("Failed to update lobby", e);
        }
    }
}

GameServer satisfies Party.Worker;
