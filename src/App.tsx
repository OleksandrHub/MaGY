import { Sidebar } from './components/layout/Sidebar';
import { TasksModule } from './modules/tasks';

function App() {
  return (
    <div className="flex min-h-screen bg-magy-dark-bg font-body">
      <Sidebar />
      <main className="p-8 flex-grow">
        <TasksModule />
      </main>
    </div>
  );
}

export default App;