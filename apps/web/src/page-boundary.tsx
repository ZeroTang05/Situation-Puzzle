/** 分包加载失败时保留返回首页和重新载入入口，不让页面异常卸载整个应用。 */
import { Component, Suspense, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { isTapH5 } from './app-runtime.js';
import { useLanguage } from './state/language.js';

export function PageLoading() {
  const { copy } = useLanguage();
  const { pathname } = useLocation();
  return (
    <div className="page-loading" role="status">
      {copy.loadingRound}
      {isTapH5 && pathname !== '/' && <Link className="btn" to="/" replace>{copy.backHome}</Link>}
    </div>
  );
}

function PageFailure() {
  const { copy } = useLanguage();
  return (
    <main className="shell narrow">
      <p role="alert">{copy.pageLoadFail}</p>
      <div className="hero-actions">
        <Link className="btn" to="/" replace>{copy.backHome}</Link>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>{copy.reload}</button>
      </div>
    </main>
  );
}

export class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }

  override render() {
    if (this.state.failed) return <PageFailure />;
    return <Suspense fallback={<PageLoading />}>{this.props.children}</Suspense>;
  }
}
