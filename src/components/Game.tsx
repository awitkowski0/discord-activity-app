import { useState, useEffect } from 'react';
import usePartySocket from 'partysocket/react';
import { useRoute, useLocation } from 'wouter';
import { useDiscord } from '../context/DiscordContext';

export default function Game() {
    const [, params] = useRoute("/game/:roomId");
    const roomId = params?.roomId;
    const [players, setPlayers] = useState<{ id: string, username: string, avatarUrl?: string }[]>([]);
    const [, setLocation] = useLocation();
    const { user } = useDiscord();

    const socket = usePartySocket({
        // host: PARTYKIT_HOST, // Removed to use relative path via proxy
        party: "game",
        room: roomId,
        onMessage(event) {
            const data = JSON.parse(event.data);
            if (data.type === 'state') {
                setPlayers(data.players);
            }
        },
    });

    // Identify user when socket opens
    useEffect(() => {
        if (socket && user) {
            const sendIdentify = () => {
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

    if (!roomId) return <div className="text-white">Invalid Room</div>;

    return (
        <div className="p-8 flex flex-col items-center min-h-screen bg-gray-900 text-white">
            <div className="w-full max-w-2xl">
                <button
                    onClick={() => setLocation("/")}
                    className="mb-6 text-gray-400 hover:text-white flex items-center gap-2"
                >
                    &larr; Back to Lobby
                </button>

                <h1 className="text-3xl font-bold mb-6">Game Room</h1>
                <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-gray-700">
                    <div className="mb-4">
                        <span className="text-gray-400 text-sm">Room ID:</span>
                        <code className="ml-2 bg-gray-900 px-2 py-1 rounded text-sm">{roomId}</code>
                    </div>

                    <h2 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2">Players ({players.length})</h2>
                    <ul className="space-y-2">
                        {players.map(player => (
                            <li key={player.id} className="flex items-center gap-2">
                                {player.avatarUrl ? (
                                    <img src={player.avatarUrl} alt={player.username} className="w-6 h-6 rounded-full" />
                                ) : (
                                    <div className="w-6 h-6 bg-green-500 rounded-full"></div>
                                )}
                                <span>{player.username}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
