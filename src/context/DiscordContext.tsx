import React, { createContext, useContext, useEffect, useState } from 'react';
import { DiscordSDK } from '@discord/embedded-app-sdk';

const DiscordContext = createContext<{ sdk: DiscordSDK | null, user: any | null }>({ sdk: null, user: null });

export const useDiscord = () => useContext(DiscordContext);

export const DiscordProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [sdk, setSdk] = useState<DiscordSDK | null>(null);
    const [ready, setReady] = useState(false);
    const [user, setUser] = useState<any>(null);
    const isInitializing = React.useRef(false);

    useEffect(() => {
        const initDiscord = async () => {
            if (isInitializing.current) return;
            isInitializing.current = true;

            try {
                // Replace 'mock_client_id' with your actual Discord Client ID from environment variables
                const discordSdk = new DiscordSDK(import.meta.env.VITE_DISCORD_CLIENT_ID || 'mock_client_id');

                // Wait for ready with a timeout
                await Promise.race([
                    discordSdk.ready(),
                    new Promise((_, reject) => setTimeout(() => reject(new Error("SDK Ready Timeout")), 5000))
                ]);

                console.log("Discord SDK is ready");

                // 1. Authorize
                console.log("Step 1: Authorizing...");
                const { code } = await discordSdk.commands.authorize({
                    client_id: import.meta.env.VITE_DISCORD_CLIENT_ID,
                    response_type: "code",
                    state: "",
                    scope: ["identify", "guilds"],
                });
                console.log("Authorized, got code");

                // 2. Exchange code for token via PartyKit
                console.log("Step 2: Exchanging code...");
                // Use relative URL to leverage Vite proxy and avoid CORS
                const partyUrl = '/parties/main/lobby';
                console.log("Fetching from:", partyUrl);

                let response;
                try {
                    response = await fetch(partyUrl, {
                        method: "POST",
                        mode: 'cors',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ type: 'auth', code }),
                    });
                } catch (fetchError: any) {
                    console.error("Fetch failed:", fetchError);
                    throw new Error(`Fetch failed: ${fetchError.message}`);
                }

                console.log("Response status:", response.status);

                if (!response.ok) {
                    const errorText = await response.text();
                    console.error("Auth response error:", errorText);
                    throw new Error(`Auth failed: ${errorText}`);
                }

                const { access_token } = await response.json();
                console.log("Got access token");

                // 3. Authenticate
                console.log("Step 3: Authenticating...");
                const auth = await discordSdk.commands.authenticate({
                    access_token,
                });

                if (auth == null) {
                    throw new Error("Authenticate command failed");
                }

                // 4. Get User
                // We can use the auth object or fetch from API. 
                // The auth object contains 'user' if the scope includes identify.
                console.log("Authenticated as:", auth.user);
                setUser(auth.user);
                setSdk(discordSdk);

            } catch (e) {
                console.error("Discord SDK Initialization Error:", e);
                // Try to log more details if available
                if (typeof e === 'object' && e !== null) {
                    console.error("Error details:", JSON.stringify(e, null, 2));
                }
            } finally {
                setReady(true);
            }
        };

        initDiscord();
    }, []);

    return (
        <DiscordContext.Provider value={{ sdk, user }}>
            {ready ? children : <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">Loading Discord SDK...</div>}
        </DiscordContext.Provider>
    );
};
