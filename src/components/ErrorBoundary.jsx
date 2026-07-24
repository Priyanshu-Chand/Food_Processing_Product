import React from 'react';
import Button from './Button';

export default class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('HimShakti render error:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6 text-center text-ink">
        <div className="glass-card max-w-lg p-8">
          <p className="subtle-label">Something went wrong</p>
          <h1 className="mt-3 font-display text-4xl text-primary">We couldn&apos;t display this page.</h1>
          <p className="mt-4 text-sm leading-7 text-ink/70">Your data is safe. Reload the page to try again.</p>
          <Button className="mt-6" onClick={() => window.location.reload()} variant="accent">Reload page</Button>
        </div>
      </div>
    );
  }
}
