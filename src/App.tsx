import { Route, Switch } from 'wouter';

import Lobby from './components/Lobby';
import Game from './components/Game';

function App() {


    // SDK might be null if running in browser, but that's okay for testing UI


    return (
        <>
            <Switch>
                <Route path="/" component={Lobby} />
                <Route path="/game/:roomId" component={Game} />
                <Route>
                    <div className="text-white p-4">404: No such page!</div>
                </Route>
            </Switch>
        </>
    );
}

export default App;
