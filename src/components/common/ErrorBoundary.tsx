import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07080D] text-[#F1F4F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0E1118] border border-[#1E2534] p-8 text-center">
            <h2 className="font-serif text-2xl font-normal tracking-tight text-white mb-2">
              Something went wrong
            </h2>
            <p className="text-sm text-[#9CA7BA] mb-6 leading-relaxed">
              We ran into an issue loading this view. Please refresh to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#121B2E] border border-[#2B3B5C] text-white text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#1B2945] transition-colors cursor-pointer"
            >
              Reload SalonFlow
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
