import { useState, useEffect } from 'react';

export default function DebugConsole() {
    const [logs, setLogs] = useState<{ type: string, message: string, timestamp: string }[]>([]);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const originalLog = console.log;
        const originalWarn = console.warn;
        const originalError = console.error;

        const addLog = (type: string, args: any[]) => {
            const message = args.map(arg =>
                typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
            ).join(' ');

            setLogs(prev => [...prev.slice(-19), {
                type,
                message,
                timestamp: new Date().toLocaleTimeString()
            }]);
        };

        console.log = (...args) => {
            originalLog(...args);
            addLog('log', args);
        };

        console.warn = (...args) => {
            originalWarn(...args);
            addLog('warn', args);
        };

        console.error = (...args) => {
            originalError(...args);
            addLog('error', args);
        };

        return () => {
            console.log = originalLog;
            console.warn = originalWarn;
            console.error = originalError;
        };
    }, []);

    if (!isVisible) {
        return (
            <button
                onClick={() => setIsVisible(true)}
                className="fixed bottom-4 right-4 bg-gray-800 text-white p-2 rounded-full shadow-lg z-50 opacity-50 hover:opacity-100"
            >
                🐞
            </button>
        );
    }

    return (
        <div className="fixed bottom-0 left-0 right-0 h-48 bg-black/90 text-green-400 font-mono text-xs p-2 z-50 overflow-y-auto border-t border-gray-700">
            <div className="flex justify-between items-center mb-2 sticky top-0 bg-black/90 pb-1 border-b border-gray-800">
                <span className="font-bold text-white">Debug Console</span>
                <div className="flex gap-2">
                    <button onClick={() => setLogs([])} className="text-gray-400 hover:text-white">Clear</button>
                    <button onClick={() => setIsVisible(false)} className="text-gray-400 hover:text-white">Close</button>
                </div>
            </div>
            <div className="space-y-1">
                {logs.map((log, i) => (
                    <div key={i} className={`break-words ${log.type === 'error' ? 'text-red-400' :
                            log.type === 'warn' ? 'text-yellow-400' : 'text-green-400'
                        }`}>
                        <span className="text-gray-500">[{log.timestamp}]</span> {log.message}
                    </div>
                ))}
            </div>
        </div>
    );
}
