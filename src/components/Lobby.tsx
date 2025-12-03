import { useState, useEffect } from 'react';
import usePartySocket from 'partysocket/react';
import { useLocation } from 'wouter';
import { useDiscord } from '../context/DiscordContext';

export default function Lobby() {
    const [rooms, setRooms] = useState<string[]>([]);
    const [users, setUsers] = useState<{ id: string, username: string, avatarUrl?: string }[]>([]);
    const [, setLocation] = useLocation();
    const { user } = useDiscord();

    const socket = usePartySocket({
        // host: PARTYKIT_HOST, // Removed to use relative path via proxy
        party: "main", // "main" is the lobby party as defined in partykit.json
        room: "lobby",
        onMessage(event) {
            const data = JSON.parse(event.data);
            if (data.type === 'state') {
                setRooms(data.rooms);
                if (data.users) {
                    console.log("Lobby received users:", data.users);
                    setUsers(data.users);
                }
            } else if (data.type === 'created') {
                setLocation(`/game/${data.roomId}`);
            }
        },
        onError(e) {
            console.error("Socket Error:", e);
        },
        onClose(e) {
            console.log("Socket Closed:", e);
        }
    });

    // Identify user when socket opens or user loads
    useEffect(() => {
        if (socket && user) {
            console.log("Effect triggered. Socket readyState:", socket.readyState);
            const sendIdentify = () => {
                console.log("Sending identify:", user.username);
                socket.send(JSON.stringify({
                    type: 'identify',
                    username: user.username,
                    avatarUrl: `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
                }));
            };

            if (socket.readyState === WebSocket.OPEN) {
                sendIdentify();
            } else {
                socket.addEventListener('open', sendIdentify);
            }

            return () => {
                socket.removeEventListener('open', sendIdentify);
            };
        }
    }, [socket, user]);

    const createRoom = () => {
        socket.send(JSON.stringify({ type: 'create' }));
    };

    return (
        <div className="p-8 flex flex-col items-center min-h-screen bg-gray-900 text-white">
            <h1 className="text-4xl font-bold mb-8 bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
                Game Lobby
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
                {/* Games Section */}
                <div>
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-2xl font-semibold">Active Games</h2>
                        <button
                            onClick={createRoom}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded shadow transition hover:scale-105"
                        >
                            + New Game
                        </button>
                    </div>

                    <div className="grid gap-4">
                        {rooms.length === 0 ? (
                            <p className="text-gray-400">No active games found.</p>
                        ) : (
                            rooms.map(roomId => (
                                <div key={roomId} className="bg-gray-800 p-4 rounded-lg shadow flex justify-between items-center border border-gray-700">
                                    <span className="font-mono text-sm">{roomId}</span>
                                    <button
                                        onClick={() => setLocation(`/game/${roomId}`)}
                                        className="bg-green-600 hover:bg-green-700 text-white font-bold py-1 px-4 rounded transition"
                                    >
                                        Join
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Users Section */}
                <div>
                    <h2 className="text-2xl font-semibold mb-4">Online Users ({users.length})</h2>
                    <div className="bg-gray-800 p-4 rounded-lg shadow border border-gray-700 max-h-[500px] overflow-y-auto">
                        {users.length === 0 ? (
                            <p className="text-gray-400">No one else is here...</p>
                        ) : (
                            <ul className="space-y-2">
                                {users.map(user => (
                                    <li key={user.id} className="flex items-center gap-2">
                                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                        <span>{user.username}</span>
                                        {user.id === socket.id && <span className="text-xs text-gray-500">(You)</span>}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
