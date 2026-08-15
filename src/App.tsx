import { Sidebar } from './components/layout/Sidebar';

function App() {
  return (
    <div style={{ display: 'flex' }}>
      <Sidebar />
      <main style={{ padding: '40px', flexGrow: 1 }}>
        <h1>Make Goals Yours</h1>
        <p>Модульна система керування часом та фінансами.</p>
      </main>
    </div>
  );
}

export default App;