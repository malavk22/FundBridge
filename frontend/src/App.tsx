import { Route, Routes } from 'react-router-dom';
import { useHealth } from './api/health';

function HomePage() {
  const { data, isLoading, isError } = useHealth();

  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="font-heading text-3xl font-bold text-navy">FundBridge</h1>
      <p className="mt-2">Verified platform for fundraisers and investors.</p>

      <section className="mt-6 rounded-card border border-line bg-card p-6">
        <h2 className="font-heading text-lg font-semibold text-navy">API status</h2>
        {isLoading && <p className="mt-2">Checking...</p>}
        {isError && <p className="mt-2 text-danger">Error: cannot reach the API.</p>}
        {data && (
          <ul className="mt-2">
            {Object.entries(data.data.services).map(([name, status]) => (
              <li key={name}>
                {name}:{' '}
                <strong className={status === 'up' ? 'text-teal' : 'text-danger'}>{status}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
    </Routes>
  );
}
