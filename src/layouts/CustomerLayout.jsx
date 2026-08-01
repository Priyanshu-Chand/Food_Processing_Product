import { Outlet } from 'react-router-dom';
import ChatAssistant from '../components/ChatAssistant';
import Navbar from '../components/Navbar';
import useAuth from '../hooks/useAuth';

export default function CustomerLayout() {
  const { status } = useAuth();
  return (
    <div className="min-h-screen bg-background text-ink">
      <Navbar />
      <main>
        <Outlet />
      </main>
      {status === 'authenticated' ? <ChatAssistant /> : null}
    </div>
  );
}
