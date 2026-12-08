import React from 'react';
import { AlertCircle, RefreshCw, Home, Sparkles } from 'lucide-react';
import { isChunkLoadError } from '../../utils/chunkReload.js';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('ErrorBoundary caught rendering error:', error, errorInfo);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return typeof this.props.fallback === 'function'
          ? this.props.fallback(this.state.error, this.handleRetry)
          : this.props.fallback;
      }

      const isChunkError = isChunkLoadError(this.state.error);

      if (isChunkError) {
        return (
          <div className="border border-line bg-surface p-8 max-w-md mx-auto my-12 rounded-sm text-center space-y-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-sm border-2 border-line-strong bg-surface-2 text-accent mx-auto">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-display text-text tracking-wide">
                New App Version Available
              </h3>
              <p className="text-xs text-muted leading-relaxed">
                Expense Splitter has been updated. Please reload the page to load the newest version.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="btn btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload App</span>
              </button>
            </div>
          </div>
        );
      }

      return (
        <div className="border border-line bg-surface p-6 max-w-lg mx-auto rounded-sm text-center space-y-4 my-8">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-sm border-2 border-line-strong bg-surface-2 text-danger mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-display text-text tracking-wide">
              {this.props.title || 'Something went wrong rendering this section'}
            </h3>
            <p className="text-xs text-muted max-w-sm mx-auto leading-relaxed">
              {this.props.message ||
                this.state.error?.message ||
                'An unexpected error occurred while displaying this content.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer"
            >
              <span>Reload Page</span>
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="btn btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Go Home</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
