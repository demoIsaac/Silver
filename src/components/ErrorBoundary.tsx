import React from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred while loading this view.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let displayText = 'Something went wrong while loading this section. Please refresh and try again.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          displayText = 'We could not complete a database request. Please refresh or check your permissions.';
        }
      } catch {
        // Non-JSON runtime error
      }

      return (
        <div className="min-h-[60vh] flex items-center justify-center px-6 py-16 bg-[#FFF8F0]">
          <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-[#1F2A5C]/10 text-center">
            <h2 className="text-xl font-bold text-[#1F2A5C] mb-3">Unable to display this page</h2>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">{displayText}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#E8923A] text-white font-semibold text-sm hover:bg-[#CC7620] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
