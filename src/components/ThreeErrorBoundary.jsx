import React from 'react';

export default class ThreeErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="w-full h-full flex items-center justify-center bg-[#060908] text-xs uppercase tracking-[0.25em] text-[#B8C2BC]">
            3D Scene Ready (Fallback Mode)
          </div>
        )
      );
    }
    return this.props.children;
  }
}
