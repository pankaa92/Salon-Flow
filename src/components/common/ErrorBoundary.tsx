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
        <div className="min-h-screen bg-[#06060B] text-[#F5F6FA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0D0E17] border border-[#23263E] p-8 text-center">
            <h2 className="font-serif text-2xl font-normal tracking-tight text-white mb-2">
              Something went wrong
            </h2>
            <p className="text-sm text-[#A1A6C2] mb-6 leading-relaxed">
              We ran into an issue loading this view. Please refresh to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.18em] font-bold hover:bg-[#5CF0FF] transition-colors cursor-pointer"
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
