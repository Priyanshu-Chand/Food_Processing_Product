import { motion } from 'framer-motion';
import ChartCard from '../components/ChartCard';
import ErrorState from '../components/ErrorState';
import Loader from '../components/Loader';
import useApiResource from '../hooks/useApiResource';

export default function Dashboard() {
  const {
    data: dashboard,
    isLoading: dashboardLoading,
    error: dashboardError,
    refetch: refetchDashboard,
  } = useApiResource('/dashboard', {
    stats: [],
    salesSeries: [],
    categoryMix: [],
    inventoryStatus: [],
    user: null,
    aiGenerationCount: 0,
    recentProducts: [],
    recentAiDescriptions: [],
    inventoryCount: 0,
  }, { auth: true });
  const {
    data: products,
    isLoading: productsLoading,
    error: productsError,
    refetch: refetchProducts,
  } = useApiResource('/products', [], { auth: true });
  const { stats, salesSeries, categoryMix, inventoryStatus, user, aiGenerationCount, inventoryCount, recentProducts, recentAiDescriptions } = dashboard;
  const isLoading = dashboardLoading || productsLoading;
  const error = dashboardError || productsError;

  if (isLoading) {
    return <Loader message="Loading analytics and catalog data from the backend." />;
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => {
          refetchDashboard();
          refetchProducts();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className="glass-card flex flex-col gap-2 p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="subtle-label">Authenticated workspace</p>
          <h2 className="mt-2 font-display text-3xl text-primary">Welcome back, {user?.name || 'HimShakti team'}</h2>
          <p className="mt-2 text-sm text-ink/65">{user?.email || 'Live operational overview'}</p>
        </div>
        <div className="flex gap-3">
          <div className="rounded-2xl bg-mist px-5 py-4 text-left md:text-right">
            <p className="text-xs uppercase tracking-[0.25em] text-primary/55">Inventory items</p>
            <p className="mt-1 font-display text-3xl text-primary">{inventoryCount}</p>
          </div>
          <div className="rounded-2xl bg-mist px-5 py-4 text-left md:text-right">
            <p className="text-xs uppercase tracking-[0.25em] text-primary/55">AI generations</p>
            <p className="mt-1 font-display text-3xl text-primary">{aiGenerationCount}</p>
          </div>
        </div>
      </section>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            className="glass-card p-5"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08, duration: 0.35 }}
          >
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-primary/55">{stat.label}</p>
            <p className="mt-4 font-display text-4xl text-primary">{stat.value}</p>
            <p className="mt-3 text-sm text-ink/65">{stat.delta}</p>
          </motion.div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <ChartCard
          data={salesSeries}
          dataKey="revenue"
          subtitle="Revenue"
          title="Monthly sales trend"
          variant="area"
          xKey="name"
        />
        <ChartCard
          data={categoryMix}
          subtitle="Mix"
          title="Category contribution"
          variant="pie"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <div className="glass-card p-6">
          <p className="subtle-label">Top Products</p>
          <h3 className="mt-2 text-2xl font-semibold text-primary">Best performing launches</h3>
          <div className="mt-6 space-y-4">
            {(recentProducts.length ? recentProducts : products.slice(0, 5)).map((product, index) => (
              <div
                key={product.id}
                className="flex items-center justify-between rounded-[22px] bg-mist px-4 py-4"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${product.imageGradient}`}
                  />
                  <div>
                    <p className="font-semibold text-primary">{product.name}</p>
                    <p className="text-sm text-ink/65">{product.category}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-accent">#{index + 1}</p>
                  <p className="text-sm text-ink/65">{product.price}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <ChartCard
          data={salesSeries}
          dataKey="orders"
          subtitle="Orders"
          title="Customer order volume"
          variant="bar"
          xKey="name"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <ChartCard
          data={inventoryStatus}
          subtitle="Inventory"
          title="Stock health overview"
          variant="pie"
        />
        <div className="glass-card p-6">
          <p className="subtle-label">Recent AI descriptions</p>
          <h3 className="mt-2 text-2xl font-semibold text-primary">Latest generated copy</h3>
          <div className="mt-6 space-y-3">
            {recentAiDescriptions.length ? recentAiDescriptions.map((item) => (
              <div className="rounded-[22px] bg-mist p-4" key={item._id || item.id}>
                <p className="font-semibold text-primary">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-ink/70">{item.description}</p>
              </div>
            )) : <p className="rounded-[22px] bg-mist p-4 text-sm leading-7 text-ink/70">No AI descriptions yet. Generate your first product story from AI Studio.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
